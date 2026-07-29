const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const axios = require('axios');

const INVENTORY_SERVICE_URL = process.env.INVENTORY_SERVICE_URL || 'http://localhost:5057';

const getProductFromInventory = async (productId) => {
  try {
    const res = await axios.get(`${INVENTORY_SERVICE_URL}/internal/products/${productId}`);
    return res.data;
  } catch (error) {
    if (error.response && error.response.status === 404) {
      throw new Error(`Product with ID ${productId} not found in inventory.`);
    }
    console.error('Error fetching product from inventory:', error.message);
    throw new Error('Failed to fetch product details from inventory service.');
  }
};

const calculateTotal = (items) => {
  return items.reduce((sum, item) => {
    return sum + (parseFloat(item.price) * parseFloat(item.quantity));
  }, 0).toFixed(2);
};

const getCart = async (partnerId) => {
  let cart = await prisma.cart.findUnique({
    where: { partnerId: parseInt(partnerId) },
    include: { items: true },
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: {
        partnerId: parseInt(partnerId),
        totalAmount: 0.00,
      },
      include: { items: true },
    });
  }

  return cart;
};

const addItemToCart = async (partnerId, productId, quantity) => {
  // 1. Validate Product via Inventory Service
  const product = await getProductFromInventory(productId);
  if (!product) throw new Error('Product not found');

  if (parseFloat(quantity) <= 0) {
    throw new Error('Quantity must be greater than 0');
  }

  // Ensure enough stock (if we want to validate strictly on add to cart)
  if (parseFloat(quantity) > product.quantity) {
    throw new Error(`Insufficient stock. Only ${product.quantity} available.`);
  }

  // 2. Get or create Cart
  let cart = await getCart(partnerId);

  // 3. Add or update Item
  const existingItem = await prisma.cartItem.findFirst({
    where: {
      cartId: cart.id,
      productId: parseInt(productId),
    },
  });

  if (existingItem) {
    await prisma.cartItem.update({
      where: { id: existingItem.id },
      data: {
        quantity: parseFloat(quantity),
        price: product.retail_price,
        productName: product.name,
        unit: product.unit,
      },
    });
  } else {
    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId: parseInt(productId),
        productName: product.name,
        quantity: parseFloat(quantity),
        price: product.retail_price,
        unit: product.unit,
      },
    });
  }

  // 4. Recalculate total
  const updatedItems = await prisma.cartItem.findMany({ where: { cartId: cart.id } });
  const totalAmount = calculateTotal(updatedItems);

  cart = await prisma.cart.update({
    where: { id: cart.id },
    data: { totalAmount },
    include: { items: true },
  });

  return cart;
};

const removeItemFromCart = async (partnerId, cartItemId) => {
  const cart = await getCart(partnerId);

  const existingItem = await prisma.cartItem.findFirst({
    where: {
      id: parseInt(cartItemId),
      cartId: cart.id,
    },
  });

  if (!existingItem) {
    throw new Error('Cart item not found in this cart.');
  }

  await prisma.cartItem.delete({
    where: { id: existingItem.id },
  });

  // Recalculate total
  const updatedItems = await prisma.cartItem.findMany({ where: { cartId: cart.id } });
  const totalAmount = calculateTotal(updatedItems);

  return await prisma.cart.update({
    where: { id: cart.id },
    data: { totalAmount },
    include: { items: true },
  });
};

const checkoutCart = async (partnerId, checkoutDetails) => {
  const { customerName, deliveryLocation, paymentMethod, paymentStatus } = checkoutDetails;

  const cart = await prisma.cart.findUnique({
    where: { partnerId: parseInt(partnerId) },
    include: { items: true },
  });

  if (!cart || cart.items.length === 0) {
    throw new Error('Cart is empty.');
  }

  // Validate stock for all items
  const inventoryUpdates = [];
  let computedTotal = 0;

  for (const item of cart.items) {
    const product = await getProductFromInventory(item.productId);
    if (parseFloat(item.quantity) > product.quantity) {
      throw new Error(`Insufficient stock for ${product.name}. Only ${product.quantity} available.`);
    }
    
    // Server-side calculation matching inventory
    computedTotal += parseFloat(product.retail_price) * parseFloat(item.quantity);

    // Prepare update data for later (deduct inventory)
    inventoryUpdates.push({
      productId: product.id,
      deductQuantity: parseFloat(item.quantity),
    });
  }

  // Use Prisma transaction to ensure atomicity
  const orderIdStr = 'ORD-' + Math.floor(100000 + Math.random() * 900000);

  // 1. If paymentStatus is Credit (or didn't pay), debit wallet (increase their debt)
  const CUSTOMER_SERVICE_URL = process.env.CUSTOMER_SERVICE_URL || 'http://localhost:5062';
  if (paymentStatus === 'Credit') {
    try {
      await axios.post(`${CUSTOMER_SERVICE_URL}/api/wallet/debit`, {
        partnerId: parseInt(partnerId),
        amount: computedTotal,
        description: `Order ${orderIdStr} created on credit`,
        referenceId: orderIdStr,
        allowNegative: true // They are allowed to owe money
      });
    } catch (e) {
      console.error('Wallet debit failed:', e.message);
      throw new Error('Failed to update wallet balance');
    }
  }

  const [order] = await prisma.$transaction([
    prisma.order.create({
      data: {
        orderId: orderIdStr,
        partnerId: parseInt(partnerId),
        customerName: customerName || 'Unknown Partner',
        deliveryLocation: deliveryLocation || 'Central Delhi',
        totalAmount: computedTotal,
        paymentStatus: paymentStatus || 'Credit',
        paymentMethod: paymentMethod || 'Credit',
        status: 'Ready for Dispatch',
        items: {
          create: cart.items.map(item => ({
            productId: item.productId,
            productName: item.productName,
            quantity: item.quantity,
            unit: item.unit,
            priceAtOrder: item.price,
          })),
        },
      },
      include: { items: true },
    }),
    // Clear the cart
    prisma.cartItem.deleteMany({
      where: { cartId: cart.id },
    }),
    prisma.cart.update({
      where: { id: cart.id },
      data: { totalAmount: 0 },
    }),
  ]);

  const db = require('../db');
  await db.query(
    `INSERT INTO order_status_history (order_id, status, updated_by_name, updated_by_role, remarks) VALUES ($1, $2, $3, $4, $5)`,
    [order.id, 'Ready for Dispatch', 'System', 'System', 'Order placed via checkout']
  );


  // Optionally, deduct inventory (via API call to inventory service)
  for (const update of inventoryUpdates) {
    try {
      await axios.post(`${INVENTORY_SERVICE_URL}/api/inventory/adjustments`, {
        productId: update.productId,
        type: 'subtract',
        quantity: update.deductQuantity,
        reason: `Order ${orderIdStr} created`
      });
    } catch (e) {
      console.error(`Failed to deduct inventory for product ${update.productId}:`, e.message);
    }
  }

  // Add reward points (1 point per 100 spent)
  const rewardPoints = Math.floor(computedTotal / 100);
  if (rewardPoints > 0) {
    try {
      await axios.post(`${CUSTOMER_SERVICE_URL}/api/rewards/add`, {
        partnerId: parseInt(partnerId),
        points: rewardPoints,
        description: `Earned from Order ${orderIdStr}`,
        referenceId: orderIdStr
      });
    } catch (e) {
      console.error('Failed to add reward points:', e.message);
    }
  }

  // Trigger referral reward if phone is provided
  if (checkoutDetails.phone) {
    try {
      await axios.post(`${CUSTOMER_SERVICE_URL}/api/referrals/trigger-reward`, {
        referredPhone: checkoutDetails.phone,
        referenceId: orderIdStr
      });
    } catch (e) {
      console.error('Failed to trigger referral reward:', e.message);
    }
  }

  try {
    await axios.post(`http://localhost:5055/api/internal/emit`, {
      event: 'new_order',
      data: {
        order_id: orderIdStr,
        customer_name: customerName || 'Unknown Partner'
      }
    }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } });
  } catch (e) {
    console.error('Failed to emit new_order event:', e.message);
  }

  return order;
};

module.exports = {
  getCart,
  addItemToCart,
  removeItemFromCart,
  checkoutCart,
};
