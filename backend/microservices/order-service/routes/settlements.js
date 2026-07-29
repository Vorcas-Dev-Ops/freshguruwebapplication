const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all drivers with their COD metrics
router.get('/drivers', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        d.id, d.name, d.driver_id, d.contact, d.image_url, d.cod_wallet_balance,
        (SELECT COUNT(*) FROM orders o WHERE o.driver_id = d.id AND o.payment_method = 'COD' AND o.status = 'Delivered') as cod_orders_count,
        COALESCE((SELECT SUM(s.amount) FROM driver_settlements s WHERE s.driver_id = d.id), 0) as total_settled
      FROM drivers d
      ORDER BY d.cod_wallet_balance DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get COD orders for a specific driver
router.get('/driver/:id/orders', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(`
      SELECT o.id, o.order_id, o.customer_name, o.delivered_at, o.cod_amount, o.collected_amount, o.settlement_status, o.settlement_date
      FROM orders o
      WHERE o.driver_id = $1 AND o.payment_method = 'COD' AND o.status = 'Delivered'
      ORDER BY o.delivered_at DESC
    `, [id]);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Process a settlement for a driver
router.post('/driver/:id/settle', async (req, res) => {
  const { id } = req.params;
  const { amount, payment_mode, notes, admin_remarks } = req.body;
  
  if (!amount || amount <= 0) {
    return res.status(400).json({ message: 'Invalid settlement amount' });
  }

  try {
    await db.query('BEGIN');

    // Insert settlement record
    const settleRes = await db.query(`
      INSERT INTO driver_settlements (driver_id, amount, payment_mode, notes, admin_remarks)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [id, amount, payment_mode, notes, admin_remarks]);
    
    const settlementId = settleRes.rows[0].id;

    // Deduct from wallet
    await db.query(`
      UPDATE drivers 
      SET cod_wallet_balance = cod_wallet_balance - $1 
      WHERE id = $2
    `, [amount, id]);

    // Update orders sequentially on a FIFO basis
    const pendingOrders = await db.query(`
      SELECT id, cod_amount, collected_amount
      FROM orders
      WHERE driver_id = $1 AND payment_method = 'COD' AND status = 'Delivered' AND settlement_status != 'Settled'
      ORDER BY delivered_at ASC
    `, [id]);

    let remainingToSettle = parseFloat(amount);

    for (let order of pendingOrders.rows) {
      if (remainingToSettle <= 0) break;

      const uncollected = parseFloat(order.cod_amount) - parseFloat(order.collected_amount);
      if (uncollected > 0) {
        const settleThisOrder = Math.min(uncollected, remainingToSettle);
        const newCollected = parseFloat(order.collected_amount) + settleThisOrder;
        
        let newStatus = 'Partially Settled';
        if (newCollected >= parseFloat(order.cod_amount)) {
          newStatus = 'Settled';
        }

        await db.query(`
          UPDATE orders 
          SET 
            collected_amount = $1, 
            settlement_status = $2, 
            settlement_date = CURRENT_TIMESTAMP, 
            settlement_reference = $3,
            payment_status = CASE WHEN $2 = 'Settled' THEN 'Paid' ELSE payment_status END
          WHERE id = $4
        `, [newCollected, newStatus, `SETTLE-${settlementId}`, order.id]);

        remainingToSettle -= settleThisOrder;
      }
    }

    await db.query('COMMIT');

    try {
      await db.query(
        'INSERT INTO activity_logs (admin_id, action, entity_name, details) VALUES ($1, $2, $3, $4)',
        [req.admin.id, `Settled COD for Driver #${id}`, 'Driver Settlement', JSON.stringify({ driver_id: id, amount: amount })]
      );
    } catch (e) {
      console.error('Failed to log settlement', e);
    }

    // Broadcast update via Socket.IO
    if (req.io) {
      req.io.emit('settlement_updated', { driverId: id, amountSettled: amount });
    }

    res.json({ message: 'Settlement processed successfully', settlement: settleRes.rows[0] });
  } catch (err) {
    await db.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ message: 'Server error during settlement' });
  }
});

// Get settlement history
router.get('/history', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT s.*, d.name as driver_name, d.driver_id as driver_code
      FROM driver_settlements s
      JOIN drivers d ON s.driver_id = d.id
      ORDER BY s.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
