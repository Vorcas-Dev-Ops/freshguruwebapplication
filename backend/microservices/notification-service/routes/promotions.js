const express = require('express');
const router = express.Router();
const db = require('../db');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    cb(null, 'promo-' + Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

// POST /api/promotions
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const { title, discount_type, discount_value, campaign_type, target_audience, start_date, end_date, priority, status } = req.body;
    let imageUrl = req.body.image_url; 

    if (req.file) {
      imageUrl = `http://localhost:5055/uploads/${req.file.filename}`;
    }

    const startDate = start_date ? new Date(start_date) : new Date();
    const endDate = end_date ? new Date(end_date) : new Date(Date.now() + 30*24*60*60*1000);

    const result = await db.query(
      `INSERT INTO promotions (title, image_url, discount_type, discount_value, campaign_type, target_audience, start_date, end_date, priority, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [title, imageUrl, discount_type, discount_value, campaign_type, target_audience, startDate, endDate, priority, status || 'Draft']
    );

    const newPromo = result.rows[0];
    
    const io = req.app.get('io');
    if (io) {
      io.emit('promotionUpdated', { type: 'CREATED', data: newPromo });
    }

    res.status(201).json(newPromo);
  } catch (err) {
    console.error('Error creating promotion:', err);
    res.status(500).json({ error: 'Failed to create promotion' });
  }
});

// GET /api/promotions
router.get('/', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM promotions ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching promotions:', err);
    res.status(500).json({ error: 'Failed to fetch promotions' });
  }
});

// GET /api/promotions/active
router.get('/active', async (req, res) => {
  try {
    const now = new Date();
    const result = await db.query(
      `SELECT * FROM promotions 
       WHERE status = 'Active' AND start_date <= $1 AND end_date >= $1 
       ORDER BY 
         CASE priority 
           WHEN 'Critical' THEN 1 
           WHEN 'High' THEN 2 
           WHEN 'Medium' THEN 3 
           WHEN 'Low' THEN 4 
           ELSE 5 
         END`,
      [now]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching active promotions:', err);
    res.status(500).json({ error: 'Failed to fetch active promotions' });
  }
});

// PUT /api/promotions/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, title, discount_value, priority } = req.body;
    
    const updateQuery = [];
    const values = [];
    let idx = 1;

    if (status) { updateQuery.push(`status = $${idx++}`); values.push(status); }
    if (title) { updateQuery.push(`title = $${idx++}`); values.push(title); }
    if (discount_value) { updateQuery.push(`discount_value = $${idx++}`); values.push(discount_value); }
    if (priority) { updateQuery.push(`priority = $${idx++}`); values.push(priority); }

    if (updateQuery.length === 0) return res.status(400).json({ error: 'No fields to update' });

    values.push(id);
    const result = await db.query(
      `UPDATE promotions SET ${updateQuery.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Promotion not found' });
    }

    const updatedPromo = result.rows[0];
    
    const io = req.app.get('io');
    if (io) {
      io.emit('promotionUpdated', { type: 'UPDATED', data: updatedPromo });
    }

    res.json(updatedPromo);
  } catch (err) {
    console.error('Error updating promotion:', err);
    res.status(500).json({ error: 'Failed to update promotion' });
  }
});

// DELETE /api/promotions/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM promotions WHERE id = $1', [id]);
    
    const io = req.app.get('io');
    if (io) {
      io.emit('promotionUpdated', { type: 'DELETED', id });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting promotion:', err);
    res.status(500).json({ error: 'Failed to delete promotion' });
  }
});

module.exports = router;
