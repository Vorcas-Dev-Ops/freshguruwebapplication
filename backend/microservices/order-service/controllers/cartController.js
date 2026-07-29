const cartService = require('../services/cartService');

const getCart = async (req, res) => {
  const { partnerId } = req.params;
  try {
    const cart = await cartService.getCart(partnerId);
    res.json(cart);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

const addItem = async (req, res) => {
  const { partnerId } = req.params;
  const { productId, quantity } = req.body;
  
  if (!productId || quantity === undefined) {
    return res.status(400).json({ message: 'productId and quantity are required.' });
  }

  try {
    const cart = await cartService.addItemToCart(partnerId, productId, quantity);
    res.json(cart);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Error adding item to cart' });
  }
};

const removeItem = async (req, res) => {
  const { partnerId, cartItemId } = req.params;
  try {
    const cart = await cartService.removeItemFromCart(partnerId, cartItemId);
    res.json(cart);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Error removing item from cart' });
  }
};

const checkout = async (req, res) => {
  const { partnerId } = req.params;
  try {
    const order = await cartService.checkoutCart(partnerId, req.body);
    res.status(201).json({ message: 'Checkout successful', order });
  } catch (error) {
    res.status(400).json({ message: error.message || 'Checkout failed' });
  }
};

module.exports = {
  getCart,
  addItem,
  removeItem,
  checkout,
};
