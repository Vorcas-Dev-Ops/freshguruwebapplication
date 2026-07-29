const express = require('express');
const router = express.Router();
const db = require('../db');

// Utility function to get driver details by id
const getDriver = async (id) => {
  const res = await db.query('SELECT * FROM drivers WHERE id = $1', [id]);
  return res.rows[0];
};

// GET /api/delivery/pending - Fetch unassigned orders
router.get('/pending', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT id, order_id, customer_name, delivery_location, total_amount, zone, delivery_slot, status, created_at
      FROM orders 
      WHERE driver_id IS NULL AND status != 'Delivered' AND status != 'Cancelled'
      ORDER BY created_at ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching pending orders:', err);
    res.status(500).json({ error: 'Failed to fetch pending orders' });
  }
});

// GET /api/delivery/active-batches - Fetch active drivers and their assigned orders
router.get('/active-batches', async (req, res) => {
  try {
    const driversRes = await db.query(`
      SELECT id, name, vehicle, status, contact
      FROM drivers 
      WHERE status = 'Active' OR status = 'Busy'
    `);
    const drivers = driversRes.rows;

    const ordersRes = await db.query(`
      SELECT id, order_id, customer_name, delivery_location, total_amount, zone, status, driver_id
      FROM orders 
      WHERE driver_id IS NOT NULL AND status != 'Delivered' AND status != 'Cancelled'
    `);
    const orders = ordersRes.rows;

    // Map orders to drivers
    const batches = drivers.map(driver => ({
      ...driver,
      orders: orders.filter(o => o.driver_id === driver.id)
    })).filter(driver => driver.orders.length > 0 || driver.status === 'Busy'); // only show busy drivers or drivers with orders

    res.json(batches);
  } catch (err) {
    console.error('Error fetching active batches:', err);
    res.status(500).json({ error: 'Failed to fetch active batches' });
  }
});

// GET /api/delivery/drivers - Fetch all active drivers
router.get('/drivers', async (req, res) => {
  try {
    const result = await db.query("SELECT id, name, vehicle, contact, status FROM drivers WHERE status = 'Active' OR status = 'Busy'");
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching drivers:', err);
    res.status(500).json({ error: 'Failed to fetch drivers' });
  }
});


// POST /api/delivery/assign - Assign multiple orders to a driver
router.get('/assign', (req, res) => res.status(405).json({error: "Use POST"}));
router.post('/assign', async (req, res) => {
  const { orderIds, driverId } = req.body;
  if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0 || !driverId) {
    return res.status(400).json({ error: 'Invalid payload' });
  }

  try {
    await db.query('BEGIN');

    // Update the orders
    const placeholders = orderIds.map((_, i) => `$${i + 2}`).join(',');
    await db.query(`
      UPDATE orders 
      SET driver_id = $1, 
          status = 'Assigned',
          assigned_at = CURRENT_TIMESTAMP
      WHERE id IN (${placeholders})
    `, [driverId, ...orderIds]);

    // Update driver status to Busy
    await db.query("UPDATE drivers SET status = 'Busy' WHERE id = $1", [driverId]);

    // Log the event for each order
    for (const orderId of orderIds) {
      await db.query(
        'INSERT INTO delivery_logs (order_id, driver_id, status, notes) VALUES ($1, $2, $3, $4)',
        [orderId, driverId, 'Assigned', 'Batch assignment by admin']
      );
      
      await db.query(
        `INSERT INTO order_status_history (order_id, status, updated_by_name, updated_by_role, remarks) VALUES ($1, $2, $3, $4, $5)`,
        [orderId, 'DRIVER_ASSIGNED', 'Admin', 'Admin', 'Driver assigned']
      );
      
      const orderRes = await db.query('SELECT order_id FROM orders WHERE id = $1', [orderId]);
      if(orderRes.rows[0]) {
        await db.query(
          'INSERT INTO activity_feed (reference_id, entity, action, status) VALUES ($1, $2, $3, $4)',
          [orderRes.rows[0].order_id, 'Delivery', 'Order Assigned', 'Completed']
        );
      }
    }

    await db.query('COMMIT');

    // Emit live update
    if (req.io) {
      req.io.emit('delivery_update', { event: 'assignment', driverId, orderIds });
    }

    res.json({ success: true, message: `${orderIds.length} orders assigned to driver.` });
  } catch (err) {
    await db.query('ROLLBACK');
    console.error('Error assigning orders:', err);
    res.status(500).json({ error: 'Failed to assign orders' });
  }
});

// POST /api/delivery/update-status - Update status of a specific order
router.post('/update-status', async (req, res) => {
  const { orderId, status, notes } = req.body;
  if (!orderId || !status) {
    return res.status(400).json({ error: 'orderId and status are required' });
  }

  try {
    await db.query('BEGIN');

    const orderRes = await db.query('SELECT driver_id, order_id FROM orders WHERE id = $1', [orderId]);
    if (orderRes.rows.length === 0) throw new Error('Order not found');
    const { driver_id, order_id } = orderRes.rows[0];

    const isDelivered = status === 'Delivered';

    // Update order
    const query = isDelivered 
      ? "UPDATE orders SET status = $1, delivered_at = CURRENT_TIMESTAMP WHERE id = $2"
      : "UPDATE orders SET status = $1 WHERE id = $2";
    await db.query(query, [status, orderId]);

    // Log
    await db.query(
      'INSERT INTO delivery_logs (order_id, driver_id, status, notes) VALUES ($1, $2, $3, $4)',
      [orderId, driver_id, status, notes || `Status updated to ${status}`]
    );

    // If delivered, check if driver has any other active orders. If not, set to Active
    if (isDelivered && driver_id) {
      const activeOrdersRes = await db.query("SELECT id FROM orders WHERE driver_id = $1 AND status != 'Delivered' AND status != 'Cancelled'", [driver_id]);
      if (activeOrdersRes.rows.length === 0) {
        await db.query("UPDATE drivers SET status = 'Active', total_orders = total_orders + 1 WHERE id = $1", [driver_id]);
      } else {
        await db.query("UPDATE drivers SET total_orders = total_orders + 1 WHERE id = $1", [driver_id]);
      }

      await db.query(
        'INSERT INTO activity_feed (reference_id, entity, action, status) VALUES ($1, $2, $3, $4)',
        [order_id, 'Delivery', 'Order Delivered', 'Completed']
      );
    }

    await db.query('COMMIT');

    if (isDelivered) {
      setImmediate(() => {
        try {
          const RewardService = require('../services/RewardService');
          RewardService.processOrderRewards(orderId).catch(err => {
            console.error('Background reward processing failed:', err);
          });
        } catch (e) {
          console.error('Failed to load RewardService:', e);
        }
      });
    }

    if (req.io) {
      req.io.emit('delivery_update', { event: 'status_update', orderId, status });
    }

    res.json({ success: true, message: `Order status updated to ${status}` });
  } catch (err) {
    await db.query('ROLLBACK');
    console.error('Error updating order status:', err);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

module.exports = router;
