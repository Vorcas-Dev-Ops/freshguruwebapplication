const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all notifications for admin
router.get('/admin', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get notifications for a specific customer
router.get('/customer/:customerId', async (req, res) => {
  const { customerId } = req.params;
  try {
    const result = await db.query(
      'SELECT * FROM notifications WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 50',
      [customerId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new notification (e.g. from simulator or integration or background queue)
router.post('/', async (req, res) => {
  const { customer_id, title, message, type, image, reference_id } = req.body;
  try {
    const result = await db.query(
      `INSERT INTO notifications 
      (title, message, type) 
      VALUES ($1, $2, $3) RETURNING *`,
      [title, message, type]
    );

    // Broadcast to the user's room if connected
    if (req.io && customer_id) {
      req.io.emit('new_notification', {
        room: `customer_${customer_id}`,
        notification: result.rows[0]
      });
      // Also emit global push_notification for flutter to intercept
      req.io.emit('push_notification', {
        title,
        body: message,
        customerId: customer_id,
        type,
        referenceId: reference_id
      });
    }

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Mark notification(s) as read
router.post('/mark-read', async (req, res) => {
  const { id, customer_id } = req.body;
  try {
    if (id) {
      await db.query('UPDATE notifications SET is_read = TRUE WHERE id = $1', [id]);
    } else if (customer_id) {
      await db.query('UPDATE notifications SET is_read = TRUE WHERE customer_id = $1', [customer_id]);
    } else {
      await db.query('UPDATE notifications SET is_read = TRUE');
    }
    res.json({ message: 'Notifications marked as read' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Price Drop internal trigger
router.post('/internal/price-drop', async (req, res) => {
  const { product_id, product_name, old_price, new_price, image_url } = req.body;
  try {
    // Ideally we'd find all customers who have this in their wishlist.
    // For now, we simulate broadcasting a general notification or to those who bought it recently.
    const message = `Price Drop! The product ${product_name} is now ₹${new_price} instead of ₹${old_price}.`;
    
    const result = await db.query(
      `INSERT INTO notifications (title, message, type, image, reference_id) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      ['Price Drop', message, 'Price Drop', image_url, product_id]
    );

    if (req.io) {
      req.io.emit('push_notification', {
        title: 'Price Drop',
        body: message,
        type: 'Price Drop',
        referenceId: product_id
      });
    }
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
