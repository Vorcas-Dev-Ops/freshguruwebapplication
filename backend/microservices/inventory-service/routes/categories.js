const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// Get all categories
router.get('/', async (req, res) => {
  try {
    const result = await db.query('SELECT id, name, image_url FROM categories ORDER BY name ASC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add new category (Protected)
router.post('/', auth, async (req, res) => {
  const { name, image_url } = req.body;
  try {
    await db.query('INSERT INTO categories (name, image_url) VALUES ($1, $2) ON CONFLICT (name) DO UPDATE SET image_url = EXCLUDED.image_url', [name, image_url]);
    res.status(201).json({ message: 'Category added' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete category (Protected)
router.delete('/:name', auth, async (req, res) => {
  const { name } = req.params;
  try {
    await db.query('DELETE FROM categories WHERE name = $1', [name]);
    res.json({ message: 'Category deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
