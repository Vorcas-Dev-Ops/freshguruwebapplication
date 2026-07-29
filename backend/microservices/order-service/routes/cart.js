const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');

// Get or Create Cart
router.get('/:partnerId', cartController.getCart);

// Add or Update Cart Item
router.post('/:partnerId/items', cartController.addItem);

// Remove Cart Item
router.delete('/:partnerId/items/:cartItemId', cartController.removeItem);

// Checkout
router.post('/:partnerId/checkout', cartController.checkout);

module.exports = router;
