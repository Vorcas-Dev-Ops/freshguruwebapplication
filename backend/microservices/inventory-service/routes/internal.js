const express = require('express');
const router = express.Router();
const db = require('../db');

// Internal: Get single product by ID (or SKU)
router.get('/products/:id', async (req, res) => {
  const { id } = req.params;
  try {
    let result;
    if (isNaN(id)) {
      result = await db.query('SELECT * FROM products WHERE sku = $1', [id]);
    } else {
      result = await db.query('SELECT * FROM products WHERE id = $1', [id]);
    }
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error fetching internal product:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
