const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const axios = require('axios');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'freshguru',
  password: process.env.DB_PASSWORD || '1234',
  port: process.env.DB_PORT || 5432,
});

const GATEWAY_URL = process.env.GATEWAY_URL || 'http://localhost:5055';
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY || 'super-secret-key-123';

const emitSocketEvent = async (event, data) => {
  try {
    await axios.post(`${GATEWAY_URL}/api/internal/emit`, {
      event,
      data
    }, {
      headers: { 'x-internal-api-key': INTERNAL_API_KEY }
    });
  } catch (error) {
    console.error('Failed to emit socket event:', error.message);
  }
};

// Customer: Get or Create Conversation
app.post('/api/support/conversations', async (req, res) => {
  const { customerId, customerName, customerPhone, customerEmail, activeOrderId } = req.body;
  if (!customerId) return res.status(400).json({ message: 'Customer ID required' });

  try {
    // Check if an OPEN conversation already exists
    const existing = await pool.query(
      `SELECT * FROM support_conversations WHERE customer_id = $1 AND status = 'OPEN' ORDER BY created_at DESC LIMIT 1`,
      [String(customerId)]
    );

    if (existing.rows.length > 0) {
      const conv = existing.rows[0];
      // Update name/phone/email if provided and changed
      if (customerName || customerPhone || customerEmail) {
        await pool.query(
          `UPDATE support_conversations SET customer_name = COALESCE($1, customer_name), customer_phone = COALESCE($2, customer_phone), customer_email = COALESCE($3, customer_email) WHERE id = $4`,
          [customerName, customerPhone, customerEmail, conv.id]
        );
        conv.customer_name = customerName || conv.customer_name;
        conv.customer_phone = customerPhone || conv.customer_phone;
        conv.customer_email = customerEmail || conv.customer_email;
      }
      return res.json(conv);
    }

    // Create a new one
    const result = await pool.query(
      `INSERT INTO support_conversations (customer_id, customer_name, customer_phone, customer_email, active_order_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [customerId, customerName, customerPhone, customerEmail, activeOrderId]
    );

    const newConv = result.rows[0];
    emitSocketEvent('conversation_created', newConv);
    res.status(201).json(newConv);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Customer: Get My Conversations
app.get('/api/support/conversations', async (req, res) => {
  const { customerId } = req.query;
  if (!customerId) return res.status(400).json({ message: 'Customer ID required' });

  try {
    const result = await pool.query(
      `SELECT * FROM support_conversations WHERE customer_id = $1 ORDER BY updated_at DESC`,
      [String(customerId)]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get Messages for a Conversation (Customer & Admin)
app.get('/api/support/conversations/:id/messages', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `SELECT * FROM support_messages WHERE conversation_id = $1 ORDER BY created_at ASC`,
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Customer: Send Message
app.post('/api/support/messages', async (req, res) => {
  const { conversationId, senderId, message } = req.body;
  if (!conversationId || !senderId || !message) {
    return res.status(400).json({ message: 'Missing fields' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO support_messages (conversation_id, sender_type, sender_id, message)
       VALUES ($1, 'CUSTOMER', $2, $3) RETURNING *`,
      [conversationId, senderId, message]
    );

    const newMsg = result.rows[0];

    // Update conversation
    await pool.query(
      `UPDATE support_conversations SET last_message = $1, last_message_at = CURRENT_TIMESTAMP, unread_count = unread_count + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [message, conversationId]
    );

    emitSocketEvent('support_message', newMsg);
    res.status(201).json(newMsg);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark messages read
app.put('/api/support/messages/read', async (req, res) => {
  const { conversationId, readerType } = req.body;
  try {
    const senderTypeToUpdate = readerType === 'ADMIN' ? 'CUSTOMER' : 'ADMIN';
    await pool.query(
      `UPDATE support_messages SET is_read = TRUE WHERE conversation_id = $1 AND sender_type = $2 AND is_read = FALSE`,
      [conversationId, senderTypeToUpdate]
    );
    
    if (readerType === 'ADMIN') {
      await pool.query(`UPDATE support_conversations SET unread_count = 0 WHERE id = $1`, [conversationId]);
    }

    emitSocketEvent('support_read', { conversationId, readerType });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Admin: Get All Conversations
app.get('/api/support/admin/conversations', async (req, res) => {
  try {
    const result = await pool.query(`SELECT * FROM support_conversations ORDER BY updated_at DESC`);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Admin: Send Message
app.post('/api/support/admin/messages', async (req, res) => {
  const { conversationId, adminId, message } = req.body;
  if (!conversationId || !adminId || !message) {
    return res.status(400).json({ message: 'Missing fields' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO support_messages (conversation_id, sender_type, sender_id, message)
       VALUES ($1, 'ADMIN', $2, $3) RETURNING *`,
      [conversationId, adminId, message]
    );

    const newMsg = result.rows[0];

    // Update conversation
    await pool.query(
      `UPDATE support_conversations SET last_message = $1, last_message_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [message, conversationId]
    );

    emitSocketEvent('support_message', newMsg);
    res.status(201).json(newMsg);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Admin: Assign Conversation
app.put('/api/support/admin/:id/assign', async (req, res) => {
  const { id } = req.params;
  const { adminId } = req.body;
  try {
    await pool.query(`UPDATE support_conversations SET assigned_admin_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`, [adminId, id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Admin: Close Conversation
app.put('/api/support/admin/:id/close', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query(`UPDATE support_conversations SET status = 'CLOSED', updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [id]);
    emitSocketEvent('conversation_closed', { conversationId: id });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

const PORT = process.env.PORT || 5063;
app.listen(PORT, () => {
  console.log(`Support Service listening on port ${PORT}`);
});
