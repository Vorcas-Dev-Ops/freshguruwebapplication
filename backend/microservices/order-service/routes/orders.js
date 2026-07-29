const express = require('express');
const router = express.Router();
const db = require('../db');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth');
const RewardService = require('../services/RewardService');
const AUTH_SVC = process.env.AUTH_SERVICE_URL || 'http://localhost:5056';
const INV_SVC = process.env.INVENTORY_SERVICE_URL || 'http://localhost:5057';

async function calculatePendingCoins(totalAmount) {
  try {
    const settings = await db.query('SELECT loyalty_enabled, reward_percent FROM loyalty_settings LIMIT 1');
    if (settings.rows.length === 0 || !settings.rows[0].loyalty_enabled) return 0;
    
    let slabs;
    try {
      slabs = await db.query('SELECT min_order_amount, reward_percent FROM reward_slabs WHERE is_active = true ORDER BY min_order_amount DESC');
    } catch (e) {
      slabs = { rows: [] };
    }
    
    if (slabs.rows.length > 0) {
      for (const slab of slabs.rows) {
        if (totalAmount >= slab.min_order_amount) {
          return Math.floor((totalAmount * slab.reward_percent) / 100);
        }
      }
      return 0;
    } else {
      const fallbackPercent = parseFloat(settings.rows[0].reward_percent || 0);
      return Math.floor((totalAmount * fallbackPercent) / 100);
    }
  } catch (err) {
    console.error('Error calculating loyalty coins:', err);
  }
  return 0;
}

// Get all orders for dispatch
router.get('/', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT o.*, 
             (SELECT string_agg(product_name, ', ') FROM order_items oi WHERE oi.order_id = o.id) as items_summary
      FROM orders o 
      ORDER BY o.created_at DESC
    `);
    const orders = result.rows;

    let drivers = [];
    let partners = [];
    try {
      const dRes = await axios.get(`${AUTH_SVC}/api/drivers`);
      drivers = dRes.data;
      const pRes = await axios.get(`${AUTH_SVC}/api/partners`);
      partners = pRes.data;
    } catch(e) { console.warn("Could not fetch auth service data:", e.message); }

    const finalOrders = orders.map(o => {
      const driver = drivers.find(d => d.id === o.driver_id) || {};
      const partner = partners.find(p => p.name === o.customer_name) || {};
      return {
        ...o,
        driver_name: driver.name,
        customer_phone: partner.phone,
        customer_email: partner.email,
        customer_shop_name: partner.shop_name,
        customer_location: partner.location,
        partner_type: partner.type,
        partner_points: partner.loyalty_points,
        partner_credit_balance: partner.credit_balance || 0
      };
    });

    res.json(finalOrders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get orders for the logged-in customer/partner
router.get('/my-orders', async (req, res) => {
  try {
    const authHeader = req.header('Authorization');
    if (!authHeader) return res.status(401).json({ message: 'No token provided' });
    
    const token = authHeader.replace('Bearer ', '');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch the partner details to get their name and shop_name
    const pRes = await axios.get(`${AUTH_SVC}/api/partners`);
    const partner = pRes.data.find(p => p.id === decoded.id) || {};

    const customerName = partner.name || '';
    const shopName = partner.shop_name || '';

    const result = await db.query(`
      SELECT o.*, 
             o.created_at as order_placed_at,
             o.total_amount as grand_total_due,
             o.total_amount as initial_total,
             o.payment_method as payment_type,
             (SELECT json_agg(json_build_object(
                'product_id', oi.product_id,
                'product_name', oi.product_name, 
                'qty_ordered', oi.quantity, 
                'invoice_items_total', oi.price_at_order,
                'image_url', COALESCE(p.image_url, '')
              )) 
              FROM order_items oi 
              LEFT JOIN products p ON (oi.product_id = p.id OR oi.product_name = p.name)
              WHERE oi.order_id = o.id) as items,
             (SELECT json_agg(json_build_object(
                'id', h.id,
                'status', h.status,
                'created_at', h.created_at,
                'updated_by_name', h.updated_by_name,
                'updated_by_role', h.updated_by_role
             ) ORDER BY h.created_at ASC)
              FROM order_status_history h
              WHERE h.order_id = o.id) as timeline
      FROM orders o 
      WHERE o.customer_name = $1 OR o.customer_name = $2
      ORDER BY o.created_at DESC
    `, [customerName, shopName]);

    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching my orders:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Simulate incoming app order
router.post('/simulate', async (req, res) => {
  const { customer_id, shop_id, customer_name, delivery_location, total_amount, payment_method, items } = req.body;

  try {
    let finalTotal = parseFloat(total_amount || 0);

    // Apply GST if enabled
    try {
      const gstRes = await db.query('SELECT gst_enabled, default_tax_rate FROM gst_settings LIMIT 1');
      if (gstRes.rows.length > 0 && gstRes.rows[0].gst_enabled) {
        const taxRate = parseFloat(gstRes.rows[0].default_tax_rate || 5);
        finalTotal = finalTotal + (finalTotal * (taxRate / 100));
      }
    } catch (e) { console.warn('Could not compute GST:', e.message); }

    let existingOrder = null;
    if (customer_id && shop_id) {
      const existingRes = await db.query(
        "SELECT * FROM orders WHERE customer_id = $1 AND shop_id = $2 AND assigned_at IS NULL AND status IN ('Ready for Dispatch', 'Approved') LIMIT 1",
        [customer_id, shop_id]
      );
      if (existingRes.rows.length > 0) existingOrder = existingRes.rows[0];
    }

    if (existingOrder) {
      if (items && items.length > 0) {
        for (const item of items) {
          const existItem = await db.query(
            "SELECT id, quantity FROM order_items WHERE order_id = $1 AND product_name = $2 LIMIT 1",
            [existingOrder.id, item.name]
          );
          if (existItem.rows.length > 0) {
             await db.query(
               "UPDATE order_items SET quantity = quantity + $1 WHERE id = $2",
               [item.quantity, existItem.rows[0].id]
             );
          } else {
             await db.query(
               "INSERT INTO order_items (order_id, product_name, quantity, price_at_order) VALUES ($1, $2, $3, $4)",
               [existingOrder.id, item.name, item.quantity, item.price]
             );
          }
        }
      }
      
      const totalRes = await db.query(
        "SELECT SUM(quantity * price_at_order) as total FROM order_items WHERE order_id = $1",
        [existingOrder.id]
      );
      const newTotal = totalRes.rows[0].total || 0;
      await db.query("UPDATE orders SET total_amount = $1 WHERE id = $2", [newTotal, existingOrder.id]);
      existingOrder.total_amount = newTotal;

      try {
        const axios = require('axios');
        await axios.post('http://localhost:5055/api/internal/emit', {
          event: 'order_updated',
          data: {
            orderId: existingOrder.order_id,
            event: 'PRODUCT_ADDED',
            title: 'Order Updated',
            message: 'Items merged into your existing order.',
            status: existingOrder.status,
            timestamp: new Date().toISOString()
          }
        }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } });
      } catch (err) { console.warn('Failed to emit:', err.message); }

      return res.status(200).json(existingOrder);
    } else {
      const order_id = 'ORD-' + Math.floor(100000 + Math.random() * 900000);
      
      const resolvedPaymentMethod = payment_method || 'Credit';
      const resolvedPaymentStatus = (resolvedPaymentMethod === 'COD' || resolvedPaymentMethod === 'Cash' || resolvedPaymentMethod === 'Credit') ? 'Credit' : 'Paid';

      const result = await db.query(
        `INSERT INTO orders (order_id, customer_id, shop_id, customer_name, delivery_location, total_amount, status, payment_method, payment_status) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
        [order_id, customer_id, shop_id, customer_name, delivery_location, finalTotal, 'ORDER_CREATED', resolvedPaymentMethod, resolvedPaymentStatus]
      );

      const order = result.rows[0];

      await db.query(
        `INSERT INTO order_status_history (order_id, status, updated_by_name, updated_by_role, remarks) VALUES ($1, $2, $3, $4, $5)`,
        [order.id, 'ORDER_CREATED', 'System', 'System', 'Order placed via app simulation']
      );

      if (items && items.length > 0) {
        for (const item of items) {
          let productId = null;
          if (item.product_id) {
            if (!isNaN(parseInt(item.product_id)) && !String(item.product_id).startsWith('prod')) {
               productId = parseInt(item.product_id);
            } else {
               try {
                 const pRes = await db.query('SELECT id FROM products WHERE sku = $1', [item.product_id]);
                 if (pRes.rows.length > 0) productId = pRes.rows[0].id;
               } catch(e) {}
            }
          }
          await db.query(
            'INSERT INTO order_items (order_id, product_name, quantity, price_at_order, product_id) VALUES ($1, $2, $3, $4, $5)',
            [order.id, item.name, item.quantity, item.price, productId]
          );
          await db.query(
            'INSERT INTO order_audit_logs (order_id, action, message) VALUES ($1, $2, $3)',
            [order.id, 'PRODUCT_ADDED', `${item.name} ×${item.quantity} added`]
          );
        }
        const totalRes = await db.query(
          "SELECT SUM(quantity * price_at_order) as total FROM order_items WHERE order_id = $1",
          [order.id]
        );
        const newTotal = totalRes.rows[0].total || 0;
        await db.query("UPDATE orders SET total_amount = $1 WHERE id = $2", [newTotal, order.id]);
        order.total_amount = newTotal;
      }

      try {
        const axios = require('axios');
        await axios.post('http://localhost:5055/api/internal/emit', {
          event: 'order_updated',
          data: {
            orderId: order.order_id,
            event: 'ORDER_CREATED',
            title: 'Order Created',
            message: 'Your new order has been created.',
            status: order.status,
            timestamp: new Date().toISOString()
          }
        }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } });
        await axios.post('http://localhost:5055/api/internal/emit', {
          event: 'new_order',
          data: {
            order_id: order.order_id,
            customer_name: order.customer_name
          }
        }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } });
      } catch (err) {}

      res.status(201).json(order);
    }
  } catch (err) {
    console.error('Error simulating order:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new order (manual sale or app)
router.post('/', async (req, res) => {
  const {
    order_id,
    customer_id,
    shop_id,
    customer_name,
    delivery_location,
    total_amount,
    loyalty_points,
    status,
    delivery_slot,
    zone,
    payment_status,
    payment_method,
    items
  } = req.body;

  try {
    let finalTotal = parseFloat(total_amount || 0);
    let redeemedCoinsAmount = parseFloat(req.body.redeemed_coins || 0);
    
    if (redeemedCoinsAmount > 0 && customer_id) {
       const partnerRes = await db.query('SELECT id, loyalty_points FROM partners WHERE id = $1', [customer_id]);
       if (partnerRes.rows.length > 0) {
         if (parseFloat(partnerRes.rows[0].loyalty_points || 0) < redeemedCoinsAmount) {
           return res.status(400).json({ message: 'Insufficient coin balance' });
         }
         finalTotal = Math.max(0, finalTotal - redeemedCoinsAmount);
       }
    }

    let pendingCoins = await calculatePendingCoins(finalTotal);

    let existingOrder = null;
    if (customer_id && shop_id) {
      const existingRes = await db.query(
        "SELECT * FROM orders WHERE customer_id = $1 AND shop_id = $2 AND assigned_at IS NULL AND status IN ('Ready for Dispatch', 'Approved') LIMIT 1",
        [customer_id, shop_id]
      );
      if (existingRes.rows.length > 0) existingOrder = existingRes.rows[0];
    }

    if (existingOrder) {
      if (items && items.length > 0) {
        for (const item of items) {
          const existItem = await db.query(
            "SELECT id, quantity, product_id FROM order_items WHERE order_id = $1 AND product_name = $2 LIMIT 1",
            [existingOrder.id, item.name]
          );
          if (existItem.rows.length > 0) {
             await db.query(
               "UPDATE order_items SET quantity = quantity + $1 WHERE id = $2",
               [item.quantity, existItem.rows[0].id]
             );
             if (existItem.rows[0].product_id) {
               await db.query(
                 "UPDATE products SET quantity = GREATEST(quantity - $1, 0), sales_count = COALESCE(sales_count, 0) + $1 WHERE id = $2",
                 [item.quantity, existItem.rows[0].product_id]
               );
             }
             await db.query(
               "INSERT INTO order_audit_logs (order_id, action, message) VALUES ($1, $2, $3)",
               [existingOrder.id, 'PRODUCT_UPDATED', `${item.name} quantity increased by ${item.quantity}`]
             );
          } else {
             let productId = null;
             if (item.product_id) {
               if (!isNaN(parseInt(item.product_id)) && !String(item.product_id).startsWith('prod')) productId = parseInt(item.product_id);
               else {
                 try {
                   const pRes = await db.query('SELECT id FROM products WHERE sku = $1', [item.product_id]);
                   if (pRes.rows.length > 0) productId = pRes.rows[0].id;
                 } catch(e) {}
               }
             }
             await db.query(
               "INSERT INTO order_items (order_id, product_id, product_name, quantity, unit, price_at_order) VALUES ($1, $2, $3, $4, $5, $6)",
               [existingOrder.id, productId, item.name, item.quantity, item.unit || 'kg', item.price]
             );
             await db.query(
               "INSERT INTO order_audit_logs (order_id, action, message) VALUES ($1, $2, $3)",
               [existingOrder.id, 'PRODUCT_ADDED', `${item.name} ×${item.quantity} added`]
             );
             if (productId) {
               await db.query(
                 "UPDATE products SET quantity = GREATEST(quantity - $1, 0), sales_count = COALESCE(sales_count, 0) + $1 WHERE id = $2",
                 [item.quantity, productId]
               );
             }
          }
        }
      }
      
      const totalRes = await db.query(
        "SELECT SUM(quantity * price_at_order) as total FROM order_items WHERE order_id = $1",
        [existingOrder.id]
      );
      let newTotal = totalRes.rows[0].total || 0;
      let newRedeemedCoins = parseFloat(existingOrder.redeemed_coins || 0) + redeemedCoinsAmount;
      newTotal = Math.max(0, newTotal - newRedeemedCoins);
      let newPendingCoins = await calculatePendingCoins(newTotal);

      await db.query("UPDATE orders SET total_amount = $1, loyalty_points = $2, redeemed_coins = $3 WHERE id = $4", [newTotal, newPendingCoins, newRedeemedCoins, existingOrder.id]);
      existingOrder.total_amount = newTotal;

      if (redeemedCoinsAmount > 0 && customer_id) {
         const pRes = await db.query('SELECT id FROM partners WHERE id = $1', [customer_id]);
         if (pRes.rows.length > 0) {
            await db.query(`
              UPDATE partners 
              SET loyalty_points = GREATEST(loyalty_points - $1, 0), total_redeemed_coins = COALESCE(total_redeemed_coins, 0) + $1
              WHERE id = $2
            `, [redeemedCoinsAmount, customer_id]);
            
            await db.query(`
              INSERT INTO coin_transactions (customer_id, order_id, transaction_type, coins, status, remarks)
              VALUES ($1, $2, 'Redeemed', $3, 'Completed', 'Coins redeemed on merged order placement')
            `, [pRes.rows[0].id, existingOrder.id, redeemedCoinsAmount]);
         }
      }

      try {
        const axios = require('axios');
        await axios.post('http://localhost:5055/api/internal/emit', {
          event: 'order_updated',
          data: {
            orderId: existingOrder.order_id,
            event: 'PRODUCT_ADDED',
            title: 'Order Updated',
            message: 'Items merged into your existing order.',
            status: existingOrder.status,
            timestamp: new Date().toISOString()
          }
        }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } });
      } catch (err) {}

      existingOrder.is_merged = true;
      return res.status(200).json(existingOrder);
    } else {
      const finalOrderId = order_id || ('ORD-' + Math.floor(100000 + Math.random() * 900000));
      let finalStatus = status || 'ORDER_CREATED';

      const result = await db.query(
        `INSERT INTO orders (
          order_id, customer_id, shop_id, customer_name, delivery_location, total_amount, 
          status, delivery_slot, zone, payment_status, payment_method, loyalty_points, redeemed_coins
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`,
        [
          finalOrderId,
          customer_id,
          shop_id,
          customer_name,
          delivery_location || zone || 'Central Delhi',
          finalTotal,
          finalStatus,
          delivery_slot || 'Morning (9AM-12PM)',
          zone || 'Central Delhi',
          payment_status || 'Credit',
          payment_method || 'Credit',
          pendingCoins,
          redeemedCoinsAmount
        ]
      );
      const newOrder = result.rows[0];

      if (redeemedCoinsAmount > 0 && customer_id) {
         const pRes = await db.query('SELECT id FROM partners WHERE id = $1', [customer_id]);
         if (pRes.rows.length > 0) {
            await db.query(`
              UPDATE partners 
              SET loyalty_points = GREATEST(loyalty_points - $1, 0), total_redeemed_coins = COALESCE(total_redeemed_coins, 0) + $1
              WHERE id = $2
            `, [redeemedCoinsAmount, customer_id]);
            
            await db.query(`
              INSERT INTO coin_transactions (customer_id, order_id, transaction_type, coins, status, remarks)
              VALUES ($1, $2, 'Redeemed', $3, 'Completed', 'Coins redeemed on order placement')
            `, [pRes.rows[0].id, newOrder.id, redeemedCoinsAmount]);
         }
      }

      await db.query(
        `INSERT INTO order_status_history (order_id, status, updated_by_name, updated_by_role, remarks) VALUES ($1, $2, $3, $4, $5)`,
        [newOrder.id, finalStatus, 'System', 'System', 'Order placed']
      );

      if (items && Array.isArray(items) && items.length > 0) {
        for (const item of items) {
          let productId = null;
          if (item.product_id) {
            if (!isNaN(parseInt(item.product_id)) && !String(item.product_id).startsWith('prod')) productId = parseInt(item.product_id);
            else {
              try {
                const pRes = await db.query('SELECT id FROM products WHERE sku = $1', [item.product_id]);
                if (pRes.rows.length > 0) productId = pRes.rows[0].id;
              } catch(e) {}
            }
          }
          await db.query(
            `INSERT INTO order_items (order_id, product_id, product_name, quantity, unit, price_at_order)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [newOrder.id, productId, item.name, item.quantity, item.unit || 'kg', item.price]
          );
          await db.query(
            'INSERT INTO order_audit_logs (order_id, action, message) VALUES ($1, $2, $3)',
            [newOrder.id, 'PRODUCT_ADDED', `${item.name} ×${item.quantity} added`]
          );
          if (productId) {
            await db.query(
              "UPDATE products SET quantity = GREATEST(quantity - $1, 0), sales_count = COALESCE(sales_count, 0) + $1 WHERE id = $2",
              [item.quantity, productId]
            );
          }
        }
        
        const totalRes = await db.query(
          "SELECT SUM(quantity * price_at_order) as total FROM order_items WHERE order_id = $1",
          [newOrder.id]
        );
        const newTotal = totalRes.rows[0].total || 0;
        await db.query("UPDATE orders SET total_amount = $1 WHERE id = $2", [newTotal, newOrder.id]);
        newOrder.total_amount = newTotal;
      }
      
      try {
        const axios = require('axios');
        await axios.post('http://localhost:5055/api/internal/emit', {
          event: 'order_updated',
          data: {
            orderId: newOrder.order_id,
            event: 'ORDER_CREATED',
            title: 'New Order Placed',
            message: 'A new order has been created.',
            status: 'Ready for Dispatch',
            timestamp: new Date().toISOString()
          }
        }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } }).catch(err => console.error(err.message));
        await axios.post('http://localhost:5055/api/internal/emit', {
          event: 'new_order',
          data: {
            order_id: newOrder.order_id,
            customer_name: newOrder.customer_name
          }
        }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } }).catch(err => console.error(err.message));
      } catch (err) {}

      newOrder.is_merged = false;
      res.status(201).json(newOrder);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message, stack: err.stack });
  }
});

// GET order audit logs
router.get('/:id/logs', async (req, res) => {
  const { id } = req.params;
  try {
    const logsRes = await db.query(
      'SELECT * FROM order_audit_logs WHERE order_id = $1 ORDER BY timestamp DESC',
      [id]
    );
    res.json(logsRes.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Bulk assign driver
router.post('/bulk-assign', async (req, res) => {
  const { orderIds, driverId } = req.body;
  try {
    const isNumeric = orderIds.every(id => typeof id === 'number' || /^\d+$/.test(id));
    let numericIds = [];
    
    if (isNumeric) {
      numericIds = orderIds.map(id => parseInt(id, 10));
      await db.query(
        `UPDATE orders SET driver_id = $1, status = $2, assigned_at = CURRENT_TIMESTAMP WHERE id IN (${numericIds.join(',')})`,
        [driverId, 'DRIVER_ASSIGNED']
      );
    } else {
      const formattedStrings = orderIds.map(id => `'${id}'`).join(',');
      const res = await db.query(
        `UPDATE orders SET driver_id = $1, status = $2, assigned_at = CURRENT_TIMESTAMP WHERE order_id IN (${formattedStrings}) RETURNING id`,
        [driverId, 'DRIVER_ASSIGNED']
      );
      numericIds = res.rows.map(row => row.id);
    }

    // Insert history for all assigned orders
    for (const orderId of numericIds) {
      await db.query(
        `INSERT INTO order_status_history (order_id, status, updated_by_name, updated_by_role, remarks) VALUES ($1, $2, $3, $4, $5)`,
        [orderId, 'DRIVER_ASSIGNED', 'Admin', 'Admin', 'Driver assigned via bulk action']
      );
    }

    try {
      const axios = require('axios');
      for (const orderId of orderIds) {
        await axios.post('http://localhost:5055/api/internal/emit', {
          event: 'order_status_update',
          room: `order_${orderId}`,
          data: {
            orderId: orderId,
            status: 'DRIVER_ASSIGNED'
          }
        }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } });

        // Push notification
        await axios.post('http://localhost:5055/api/internal/emit', {
          event: 'order_updated',
          data: {
            orderId: orderId,
            event: 'STATUS_UPDATED',
            title: 'Driver Assigned',
            message: 'A delivery partner has been assigned to your order.',
            status: 'DRIVER_ASSIGNED',
            timestamp: new Date().toISOString()
          }
        }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } });
      }
    } catch (err) {}
    res.json({ message: 'Driver assigned successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message, stack: err.stack });
  }
});

// Bulk finalize dispatch
router.post('/bulk-dispatch', async (req, res) => {
  const { orderIds } = req.body;
  try {
    await db.query(
      "UPDATE orders SET status = $1, dispatch_time = CURRENT_TIMESTAMP, out_for_delivery_at = CURRENT_TIMESTAMP WHERE id = ANY($2)",
      ['OUT_FOR_DELIVERY', orderIds]
    );

    for (const orderId of orderIds) {
      await db.query(
        `INSERT INTO order_status_history (order_id, status, updated_by_name, updated_by_role, remarks) VALUES ($1, $2, $3, $4, $5)`,
        [orderId, 'OUT_FOR_DELIVERY', 'Admin', 'Admin', 'Order dispatched via bulk action']
      );
    }

    try {
      const axios = require('axios');
      for (const orderId of orderIds) {
        await axios.post('http://localhost:5055/api/internal/emit', {
          event: 'order_status_update',
          room: `order_${orderId}`,
          data: {
            orderId: orderId,
            status: 'OUT_FOR_DELIVERY'
          }
        }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } });

        await axios.post('http://localhost:5055/api/internal/emit', {
          event: 'order_updated',
          data: {
            orderId: orderId,
            event: 'STATUS_UPDATED',
            title: 'Out for Delivery',
            message: 'Your order is out for delivery.',
            status: 'OUT_FOR_DELIVERY',
            timestamp: new Date().toISOString()
          }
        }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } });
      }
    } catch (err) {}
    res.json({ message: 'Orders dispatched successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get order items by order_id string
router.get('/items/by-order/:orderId', async (req, res) => {
  const { orderId } = req.params;
  try {
    const result = await db.query(`
      SELECT oi.*
      FROM order_items oi 
      JOIN orders o ON oi.order_id = o.id 
      WHERE o.order_id = $1
    `, [orderId]);
    
    let items = result.rows;
    let products = [];
    try {
      const prodRes = await axios.get(`${INV_SVC}/api/inventory`);
      products = prodRes.data;
    } catch (e) { console.warn("Failed to fetch products:", e.message); }

    items = items.map(oi => {
      const p = products.find(prod => prod.id === oi.product_id) || {};
      return {
        ...oi,
        image_url: p.image_url,
        description: p.description,
        tax_type: p.tax_type,
        retail_price: p.retail_price,
        product_unit: p.unit
      };
    });

    res.json(items);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Legacy support or fallback (keep it at the end)
router.get('/:orderId/items', async (req, res) => {
  const { orderId } = req.params;
  try {
    const result = await db.query(
      'SELECT oi.* FROM order_items oi JOIN orders o ON oi.order_id = o.id WHERE o.order_id = $1',
      [orderId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update order item quantity
router.put('/items/:id', async (req, res) => {
  const { id } = req.params;
  const { quantity, damaged_quantity } = req.body;
  try {
    // 1. Fetch current item to calculate difference
    const currentItemRes = await db.query('SELECT product_id, quantity FROM order_items WHERE id = $1', [id]);
    if (currentItemRes.rows.length === 0) return res.status(404).json({ message: 'Item not found' });
    
    const currentItem = currentItemRes.rows[0];
    const oldQuantity = currentItem.quantity;
    const diff = quantity - oldQuantity; // e.g., if updated from 5 to 7, diff is 2 (we need to deduct 2 more). If updated from 5 to 3, diff is -2 (we need to restore 2).

    // 2. Update quantity
    const updateRes = await db.query(
      'UPDATE order_items SET quantity = $1, damaged_quantity = COALESCE($2, damaged_quantity) WHERE id = $3 RETURNING order_id, product_id',
      [quantity, damaged_quantity, id]
    );
    
    if (updateRes.rows.length > 0) {
      const orderId = updateRes.rows[0].order_id;
      const productId = updateRes.rows[0].product_id;

      // 3. Adjust main inventory stock based on diff
      if (productId && diff !== 0) {
         if (diff > 0) {
           // increased quantity, deduct from stock
           await db.query('UPDATE products SET quantity = GREATEST(quantity - $1, 0), sales_count = COALESCE(sales_count, 0) + $1 WHERE id = $2', [diff, productId]);
         } else {
           // decreased quantity, restore to stock
           await db.query('UPDATE products SET quantity = quantity + $1, sales_count = GREATEST(COALESCE(sales_count, 0) - $1, 0) WHERE id = $2', [Math.abs(diff), productId]);
         }
      }

      // 4. Recalculate total
      const totalRes = await db.query(
        'SELECT SUM(quantity * price_at_order) as total FROM order_items WHERE order_id = $1',
        [orderId]
      );
      const newTotal = totalRes.rows[0].total || 0;
      await db.query('UPDATE orders SET total_amount = $1 WHERE id = $2', [newTotal, orderId]);
    }

    res.json({ message: 'Item updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update order issue (remarks & photos)
router.put('/:id/issue', async (req, res) => {
  const { id } = req.params;
  const { remarks, damaged_products_media } = req.body;
  try {
    let orderRes;
    if (!isNaN(parseInt(id)) && /^\d+$/.test(id)) {
      orderRes = await db.query('SELECT * FROM orders WHERE id = $1', [parseInt(id, 10)]);
    } else {
      orderRes = await db.query('SELECT * FROM orders WHERE order_id = $1', [id]);
    }
    if (orderRes.rows.length === 0) return res.status(404).json({ message: 'Order not found' });
    const order = orderRes.rows[0];

    const mediaJson = damaged_products_media ? JSON.stringify(damaged_products_media) : null;

    await db.query(
      'UPDATE orders SET issue_remarks = $1, damaged_products_media = $2 WHERE id = $3',
      [remarks, mediaJson, order.id]
    );

    res.json({ message: 'Order issue updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message, stack: err.stack });
  }
});

// GET a single order by ID with timeline
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const orderRes = await db.query('SELECT * FROM orders WHERE order_id = $1', [id]);
    if (orderRes.rows.length === 0) return res.status(404).json({ message: 'Order not found' });
    const order = orderRes.rows[0];

    let partner = {};
    let driverName = 'Unassigned';
    try {
      const pRes = await axios.get(`${AUTH_SVC}/api/partners`);
      partner = pRes.data.find(p => p.name === order.customer_name) || {};
      
      if (order.driver_id) {
        const dRes = await axios.get(`${AUTH_SVC}/api/drivers`);
        const driver = dRes.data.find(d => String(d.id) === String(order.driver_id) || d.driver_id === order.driver_id);
        if (driver) driverName = driver.name;
      }
    } catch(e) {}

    const historyRes = await db.query('SELECT * FROM order_status_history WHERE order_id = $1 ORDER BY created_at ASC', [order.id]);
    
    res.json({
      ...order,
      customer_email: partner.email,
      customer_phone: partner.phone,
      driver_name: driverName,
      timeline: historyRes.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

const allowedTransitions = {
  ORDER_CREATED: ["ORDER_ACCEPTED", "CANCELLED"],
  ORDER_ACCEPTED: ["DRIVER_ASSIGNED", "ASSIGNED"],
  DRIVER_ASSIGNED: ["DRIVER_ACCEPTED", "OUT_FOR_DELIVERY", "DRIVER_NEAR_CUSTOMER", "DELIVERED"],
  ASSIGNED: ["DRIVER_ACCEPTED", "OUT_FOR_DELIVERY", "DRIVER_NEAR_CUSTOMER", "DELIVERED"],
  DRIVER_ACCEPTED: ["PACKING_STARTED", "OUT_FOR_DELIVERY", "DRIVER_NEAR_CUSTOMER"],
  PACKING_STARTED: ["PACKING_COMPLETED", "OUT_FOR_DELIVERY", "DRIVER_NEAR_CUSTOMER"],
  PACKING_COMPLETED: ["OUT_FOR_DELIVERY", "DRIVER_NEAR_CUSTOMER"],
  OUT_FOR_DELIVERY: ["DRIVER_NEAR_CUSTOMER", "DELIVERED"],
  DRIVER_NEAR_CUSTOMER: ["DELIVERED"]
};

const allowedRoles = {
  ORDER_ACCEPTED: ['Admin'],
  DRIVER_ASSIGNED: ['Admin'],
  DRIVER_ACCEPTED: ['Driver'],
  PACKING_STARTED: ['Driver'],
  PACKING_COMPLETED: ['Driver'],
  OUT_FOR_DELIVERY: ['Driver'],
  DRIVER_NEAR_CUSTOMER: ['Driver'],
  DELIVERED: ['Driver'],
  CANCELLED: ['Admin', 'Customer'] // Customer can cancel via app if needed
};

// Update order status
router.patch('/:id/status', auth, async (req, res) => {
  const { id } = req.params;
  const { status, remarks, proof_of_delivery_url, damaged_products_media, payment_method, payment_status } = req.body;
  try {
    // 1. Fetch current order
    let orderRes;
    if (!isNaN(parseInt(id)) && /^\d+$/.test(id)) {
      orderRes = await db.query('SELECT * FROM orders WHERE id = $1', [parseInt(id, 10)]);
    } else {
      orderRes = await db.query('SELECT * FROM orders WHERE order_id = $1', [id]);
    }
    if (orderRes.rows.length === 0) return res.status(404).json({ message: 'Order not found' });
    const order = orderRes.rows[0];

    const currentStatus = order.status ? order.status.toUpperCase() : 'UNKNOWN';

    // 2. Validate state transition (skip if Admin forcefully updating or if it's cancelling)
    // For now we enforce strictly unless it's CANCELLED
    if (status !== 'CANCELLED') {
      const allowedNext = allowedTransitions[currentStatus];
      if (currentStatus !== status && (!allowedNext || !allowedNext.includes(status))) {
         return res.status(400).json({ message: `Invalid status transition from ${currentStatus} to ${status}` });
      }
    }

    // 3. Validate Role
    const requiredRoles = allowedRoles[status];
    const userRole = req.admin ? (req.admin.role || 'Admin') : (req.user ? req.user.role : 'Unknown');
    const isDriver = req.user && req.user.role === 'driver';
    const isAdmin = userRole.toLowerCase().includes('admin');
    
    // Convert role to standard string for checking
    const checkRole = isDriver ? 'Driver' : (isAdmin ? 'Admin' : 'Customer');
    if (requiredRoles && !requiredRoles.includes(checkRole)) {
       return res.status(403).json({ message: `Role ${checkRole} is not allowed to set status to ${status}` });
    }

    // 4. Update status and new fields in orders table
    let updateQuery = 'UPDATE orders SET status = $1';
    let queryParams = [status];
    let paramIndex = 2;

    if (proof_of_delivery_url) {
      updateQuery += `, proof_of_delivery_url = $${paramIndex}`;
      queryParams.push(proof_of_delivery_url);
      paramIndex++;
    }
    if (damaged_products_media) {
      updateQuery += `, damaged_products_media = $${paramIndex}`;
      queryParams.push(JSON.stringify(damaged_products_media));
      paramIndex++;
    }
    if (remarks) {
      updateQuery += `, delivery_remarks = $${paramIndex}`;
      queryParams.push(remarks);
      paramIndex++;
    }
    if (payment_method) {
      updateQuery += `, payment_method = $${paramIndex}`;
      queryParams.push(payment_method);
      paramIndex++;
    }
    if (payment_status) {
      updateQuery += `, payment_status = $${paramIndex}`;
      queryParams.push(payment_status);
      paramIndex++;
    }
    if (status === 'OUT_FOR_DELIVERY') {
      updateQuery += `, out_for_delivery_at = CURRENT_TIMESTAMP`;
    }
    if (status === 'DRIVER_ACCEPTED') {
      updateQuery += `, picked_up_at = CURRENT_TIMESTAMP`;
    }
    if (status === 'DELIVERED') {
      updateQuery += `, delivered_at = CURRENT_TIMESTAMP`;
    }
    if (status === 'CANCELLED') {
      updateQuery += `, cancelled_at = CURRENT_TIMESTAMP`;
    }

    updateQuery += ` WHERE id = $${paramIndex}`;
    queryParams.push(order.id);

    await db.query(updateQuery, queryParams);

    // 5. Insert history
    const userId = req.user ? req.user.id : (req.admin ? req.admin.id : null);
    const userName = req.user ? (req.user.name || req.user.username) : (req.admin ? req.admin.name : 'Unknown');
    await db.query(
      `INSERT INTO order_status_history (order_id, status, updated_by_id, updated_by_name, updated_by_role, remarks) VALUES ($1, $2, $3, $4, $5, $6)`,
      [order.id, status, userId, userName, checkRole, remarks || '']
    );

    // 6. Handle specific side effects (e.g., COD Collection for Delivered)
    if (status === 'DELIVERED') {
      if (order.payment_method === 'COD') {
        try {
          const codAmount = order.total_amount;
          await db.query(`UPDATE orders SET cod_amount = $1, collected_amount = 0, settlement_status = 'Pending' WHERE id = $2`, [codAmount, order.id]);
          if (order.driver_id) {
            await db.query(`UPDATE drivers SET cod_wallet_balance = COALESCE(cod_wallet_balance, 0) + $1 WHERE id = $2`, [codAmount, order.driver_id]);
          }
          
          const axios = require('axios');
          await axios.post('http://localhost:5055/api/internal/emit', {
            event: 'cod_collected',
            data: { orderId: order.id, driverId: order.driver_id, amount: codAmount }
          }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } }).catch(() => {});
        } catch (err) {
          console.error('Error updating COD logic:', err.message);
        }
      }

      try {
        await RewardService.processOrderRewards(order.id);
      } catch (err) {
        console.warn('Could not process rewards at this time:', err.message);
      }
    }

    if (status === 'CANCELLED' || status === 'REFUNDED' || status === 'REJECTED' || status === 'DELIVERY_FAILED') {
      try {
        await RewardService.reverseOrderRewards(order.id);
      } catch (err) {
        console.warn('Could not reverse rewards:', err.message);
      }

      // Restore inventory
      try {
        const orderItems = await db.query('SELECT product_id, quantity FROM order_items WHERE order_id = $1', [order.id]);
        for (const item of orderItems.rows) {
          if (item.product_id) {
            await db.query(
              'UPDATE products SET quantity = quantity + $1, sales_count = GREATEST(COALESCE(sales_count, 0) - $1, 0) WHERE id = $2',
              [item.quantity, item.product_id]
            );
          }
        }
      } catch (err) {
        console.warn('Could not restore inventory on cancellation:', err.message);
      }
    }

    // 7. Emit Socket.io Room Event
    try {
      const axios = require('axios');
      // internal webhook will broadcast io.to('order_' + orderId)
      // We will adjust gateway to handle targeted emitting or just emit globally but include room
      await axios.post('http://localhost:5055/api/internal/emit', {
        event: 'order_status_update',
        room: `order_${id}`,
        data: {
          orderId: id,
          status: status,
          customer_name: order.customer_name
        }
      }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } });
    } catch (err) { console.warn('Failed to emit to socket:', err.message); }

    // 8. Notifications (Push)
    const pushNotificationStatuses = {
      'ORDER_CONFIRMED': { title: 'Order Confirmed', msg: 'Your order has been confirmed.' },
      'DRIVER_ASSIGNED': { title: 'Driver Assigned', msg: 'A delivery partner has been assigned to your order.' },
      'PACKING_STARTED': { title: 'Order Being Packed', msg: 'Your order is currently being packed.' },
      'OUT_FOR_DELIVERY': { title: 'Out for Delivery', msg: 'Your order is out for delivery.' },
      'DRIVER_NEAR_CUSTOMER': { title: 'Driver Arriving Soon', msg: 'Your driver is arriving soon.' },
      'DELIVERED': { title: 'Order Delivered', msg: 'Your order has been delivered successfully.' }
    };

    if (pushNotificationStatuses[status]) {
      try {
        const axios = require('axios');
        const notif = pushNotificationStatuses[status];
        await axios.post('http://localhost:5055/api/internal/emit', {
          event: 'order_updated',
          data: {
            orderId: id,
            event: 'STATUS_UPDATED',
            title: notif.title,
            message: notif.msg,
            status: status,
            timestamp: new Date().toISOString()
          }
        }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } });

        // Also save to notifications database so customer app can fetch it
        await axios.post('http://localhost:5055/api/notifications', {
          customer_id: order.customer_id,
          title: notif.title,
          message: notif.msg,
          type: 'ORDER_UPDATE',
          reference_id: id.toString()
        });
        
        // Notify admin if delivered
        if (status === 'DELIVERED') {
          const driverText = order.driver_name ? ` by ${order.driver_name}` : '';
          const payStat = payment_status || order.payment_status || 'Paid';
          await axios.post('http://localhost:5055/api/notifications', {
            customer_id: null, // target admin
            title: 'Order Delivered',
            message: `Order #${id} was delivered successfully${driverText}. Payment: ${payStat}.`,
            type: 'ADMIN_ALERT',
            reference_id: id.toString()
          }).catch(err => console.error('Admin Notif Error:', err.message));
        }
      } catch (err) {}
    }

    res.json({ message: 'Order status updated successfully', status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Update order delivery slot
router.put('/:id/delivery-slot', async (req, res) => {
  const { id } = req.params;
  const { slot } = req.body;
  try {
    await db.query(
      'UPDATE orders SET delivery_slot = $1 WHERE order_id = $2',
      [slot, id]
    );
    res.json({ message: 'Order delivery slot updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update order location/address
router.put('/:id/location', async (req, res) => {
  const { id } = req.params;
  const { location } = req.body;
  try {
    await db.query(
      'UPDATE orders SET delivery_location = $1 WHERE order_id = $2',
      [location, id]
    );
    res.json({ message: 'Order delivery location updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update order zone
router.put('/:id/zone', async (req, res) => {
  const { id } = req.params;
  const { zone } = req.body;
  try {
    await db.query(
      'UPDATE orders SET zone = $1 WHERE order_id = $2',
      [zone, id]
    );
    res.json({ message: 'Order delivery zone updated successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// ── GET /orders/:id/invoice/download ───────────────────────────────────────
// Downloads the invoice PDF for a given order
router.get('/:id/invoice/download', async (req, res) => {
  const { id } = req.params;
  try {
    let orderRes;
    if (!isNaN(parseInt(id)) && /^\d+$/.test(id)) {
      orderRes = await db.query('SELECT * FROM orders WHERE id = $1', [parseInt(id, 10)]);
    } else {
      orderRes = await db.query('SELECT * FROM orders WHERE order_id = $1', [id]);
    }
    if (orderRes.rows.length === 0) return res.status(404).json({ message: 'Order not found' });
    const order = orderRes.rows[0];

    const itemsRes = await db.query('SELECT * FROM order_items WHERE order_id = $1', [order.id]);
    const items = itemsRes.rows;

    const formattedOrder = {
      ...order,
      items: items.map(item => ({
        name: item.product_name || 'Fresh Item',
        qty: item.quantity,
        unit: item.unit || 'kg',
        rate: item.price_at_order,
      })),
      createdAt: order.created_at,
      paymentStatus: order.payment_status,
      paymentMethod: order.payment_method,
    };

    const axios = require('axios');
    const jwt = require('jsonwebtoken');
    const token = jwt.sign({ id: 'system', role: 'system' }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '1h' });

    const response = await axios.post('http://localhost:5055/api/invoice/generate-pdf', {
      invoice: formattedOrder
    }, {
      responseType: 'arraybuffer',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename=invoice-${order.order_id}.pdf`);
    res.send(response.data);
  } catch (err) {
    console.error('Failed to download invoice:', err.message);
    res.status(500).json({ message: 'Failed to generate invoice' });
  }
});



// ── GET /orders/:id/payment/qr ─────────────────────────────────────────────
// Returns UPI URI and amount for rendering a QR code in the Flutter app.
// The Flutter app renders the QR; no image is generated server-side.
router.get('/:id/payment/qr', auth, async (req, res) => {
  const { id } = req.params;
  try {
    let orderRes;
    if (!isNaN(parseInt(id)) && /^\d+$/.test(id)) {
      orderRes = await db.query('SELECT * FROM orders WHERE id = $1', [parseInt(id, 10)]);
    } else {
      orderRes = await db.query('SELECT * FROM orders WHERE order_id = $1', [id]);
    }
    if (orderRes.rows.length === 0) return res.status(404).json({ message: 'Order not found' });
    const order = orderRes.rows[0];

    // Recalculate current total (may differ from initial if items updated)
    const totalRes = await db.query(
      'SELECT SUM(quantity * price_at_order) as total FROM order_items WHERE order_id = $1',
      [order.id]
    );
    const amount = parseFloat(totalRes.rows[0].total || order.total_amount || 0);

    // UPI URI — merchant VPA should come from config in production
    const merchantVpa = process.env.MERCHANT_UPI_VPA || 'freshguru@upi';
    const merchantName = encodeURIComponent('FreshGuru');
    const tn = encodeURIComponent(`Order #${order.order_id || id}`);
    const upiUri = `upi://pay?pa=${merchantVpa}&pn=${merchantName}&am=${amount.toFixed(2)}&cu=INR&tn=${tn}`;

    res.json({
      orderId: id,
      upiUri,
      amount,
      currency: 'INR',
      merchantName: 'FreshGuru',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ── POST /orders/:id/payment/confirm ──────────────────────────────────────
// Called when payment is confirmed (e.g., by payment gateway webhook).
// Emits a payment_success Socket.IO event to notify all clients.
router.post('/:id/payment/confirm', auth, async (req, res) => {
  const { id } = req.params;
  const { payment_status = 'PAID', payment_method } = req.body;
  try {
    let orderRes;
    if (!isNaN(parseInt(id)) && /^\d+$/.test(id)) {
      orderRes = await db.query('SELECT * FROM orders WHERE id = $1', [parseInt(id, 10)]);
    } else {
      orderRes = await db.query('SELECT * FROM orders WHERE order_id = $1', [id]);
    }
    if (orderRes.rows.length === 0) return res.status(404).json({ message: 'Order not found' });
    const order = orderRes.rows[0];

    // Update payment status
    let updateQuery = 'UPDATE orders SET payment_status = $1';
    const params = [payment_status];
    if (payment_method) {
      updateQuery += ', payment_method = $2 WHERE id = $3';
      params.push(payment_method, order.id);
    } else {
      updateQuery += ' WHERE id = $2';
      params.push(order.id);
    }
    await db.query(updateQuery, params);

    // Emit payment_success via WebSocket
    try {
      const axios = require('axios');
      await axios.post('http://localhost:5055/api/internal/emit', {
        event: 'payment_success',
        room: `order_${id}`,
        data: {
          orderId: id,
          paymentStatus: payment_status,
          paymentMethod: payment_method,
        }
      }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } });
    } catch (err) { console.warn('Failed to emit payment_success:', err.message); }

    res.json({ message: 'Payment confirmed', orderId: id, paymentStatus: payment_status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
