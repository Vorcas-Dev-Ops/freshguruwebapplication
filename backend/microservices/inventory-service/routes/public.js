const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all enabled products with search, category filtering, and pagination
router.get('/products', async (req, res) => {
  try {
    const { search, category, page = 1, limit = 20 } = req.query;
    
    let query = 'SELECT id, sku, name, category, retail_price as "retailPrice", discount, unit, min_order_qty as "minOrderQty", image_url as "imageUrl", description FROM products WHERE enabled = true';
    const params = [];
    let paramCount = 1;

    if (search) {
      query += ` AND name ILIKE $${paramCount}`;
      params.push(`%${search}%`);
      paramCount++;
    }

    if (category) {
      query += ` AND category = $${paramCount}`;
      params.push(category);
      paramCount++;
    }

    const offset = (page - 1) * limit;
    query += ` ORDER BY name ASC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await db.query(query, params);
    
    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) FROM products WHERE enabled = true';
    const countParams = [];
    if (search) { countQuery += ` AND name ILIKE $1`; countParams.push(`%${search}%`); }
    if (category) { countQuery += search ? ` AND category = $2` : ` AND category = $1`; countParams.push(category); }
    
    const countResult = await db.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      data: result.rows,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single product by ID
router.get('/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(
      'SELECT id, sku, name, category, retail_price as "retailPrice", discount, unit, min_order_qty as "minOrderQty", image_url as "imageUrl", description FROM products WHERE id = $1 AND enabled = true',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all categories
router.get('/categories', async (req, res) => {
  try {
    const result = await db.query('SELECT name, image_url FROM categories ORDER BY name ASC');
    res.json(result.rows.map(row => ({ name: row.name, image_url: row.image_url })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
