const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

const axios = require('axios');
const AUTH_SVC = process.env.AUTH_SERVICE_URL || 'http://localhost:5056';

// Get all orders assigned to the logged-in driver
router.get('/orders', auth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT 
        o.id,
        o.order_id,
        '0' as customer_id,
        o.customer_name as customer_contact,
        o.delivery_location,
        o.delivery_slot,
        o.zone as route_id,
         1 as stop_sequence,
        o.status,
        o.payment_method as payment_type,
        o.total_amount as initial_total,
        o.total_amount as final_order_total,
        0 as previous_balance_carried,
        o.total_amount as grand_total_due,
        o.created_at as order_placed_at
       FROM orders o 
       WHERE o.driver_id = $1 
         AND UPPER(o.status) IN ('ASSIGNED', 'DRIVER_ASSIGNED', 'DRIVER_ACCEPTED', 'PACKING_STARTED', 'PACKING_COMPLETED', 'OUT_FOR_DELIVERY', 'DRIVER_NEAR_CUSTOMER')
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );

    let orders = result.rows;

    if (orders.length > 0) {
      const orderIds = orders.map(o => o.id);
      const itemsResult = await db.query(
        `SELECT oi.id as item_id, oi.order_id, oi.product_name, oi.quantity, oi.quantity as weight, oi.price_at_order as price, p.image_url 
         FROM order_items oi 
         LEFT JOIN products p ON (oi.product_id = p.id OR (oi.product_id IS NULL AND LOWER(oi.product_name) = LOWER(p.name))) 
         WHERE oi.order_id = ANY($1)`,
        [orderIds]
      );
      
      const itemsByOrderId = {};
      itemsResult.rows.forEach(item => {
        if (!itemsByOrderId[item.order_id]) itemsByOrderId[item.order_id] = [];
        itemsByOrderId[item.order_id].push({
          id: item.item_id || item.product_name, // fallback id
          name: item.product_name,
          quantity: item.quantity,
          weight: item.weight,
          price: item.price,
          imageUrl: item.image_url
        });
      });

      // Fetch partners to get phone and shop name
      let partners = [];
      try {
        const pRes = await axios.get(`${AUTH_SVC}/api/partners`);
        partners = pRes.data;
      } catch(e) { console.warn("Could not fetch auth service data:", e.message); }

      orders = orders.map(order => {
        const partner = partners.find(p => p.name === order.customer_contact) || {};
        return {
          ...order,
          items: itemsByOrderId[order.id] || [],
          customer_name: order.customer_contact,
          shop_name: partner.shop_name || order.customer_contact,
          customer_phone: partner.phone || ''
        };
      });
    }

    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get a single order by ID
router.get('/orders/:id', auth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT 
        o.id,
        o.order_id,
        '0' as customer_id,
        o.customer_name as customer_contact,
        o.delivery_location,
        o.delivery_slot,
        o.zone as route_id,
        1 as stop_sequence,
        o.status,
        o.payment_method as payment_type,
        o.total_amount as initial_total,
        o.total_amount as final_order_total,
        0 as previous_balance_carried,
        o.total_amount as grand_total_due,
        o.created_at as order_placed_at
       FROM orders o 
       WHERE o.driver_id = $1 AND o.id = $2`,
      [req.user.id, req.params.id]
    );

    if (result.rows.length === 0) return res.status(404).json({ message: 'Order not found' });

    let order = result.rows[0];

    const itemsResult = await db.query(
      `SELECT oi.id as item_id, oi.order_id, oi.product_name, oi.quantity, oi.quantity as weight, oi.price_at_order as price, p.image_url 
       FROM order_items oi 
       LEFT JOIN products p ON (oi.product_id = p.id OR (oi.product_id IS NULL AND LOWER(oi.product_name) = LOWER(p.name))) 
       WHERE oi.order_id = $1`,
      [order.id]
    );

    order.items = itemsResult.rows.map(item => ({
      id: item.item_id || item.product_name,
      name: item.product_name,
      quantity: item.quantity,
      weight: item.weight,
      price: item.price,
      imageUrl: item.image_url
    }));

    // Fetch partners to get phone and shop name
    let partners = [];
    try {
      const pRes = await axios.get(`${AUTH_SVC}/api/partners`);
      partners = pRes.data;
    } catch(e) { console.warn("Could not fetch auth service data:", e.message); }

    const partner = partners.find(p => p.name === order.customer_contact) || {};
    order = {
      ...order,
      customer_name: order.customer_contact,
      shop_name: partner.shop_name || order.customer_contact,
      customer_phone: partner.phone || ''
    };

    res.json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Note: Driver status updates (accept, pickup, reach, delivered) have been deprecated
// in favor of the unified PATCH /orders/:id/status API in orders.js, which enforces
// State Machine transitions, role-based access control, and order_status_history.

// Get delivery history (Delivered orders)
router.get('/history', auth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT 
        o.id,
        '0' as customer_id,
        o.customer_name as customer_contact,
        o.delivery_location,
        o.delivery_slot,
        o.zone as route_id,
        1 as stop_sequence,
        o.status,
        o.payment_method as payment_type,
        o.total_amount as initial_total,
        o.total_amount as final_order_total,
        0 as previous_balance_carried,
        o.total_amount as grand_total_due,
        o.created_at as order_placed_at,
        o.delivered_at as delivered_at
       FROM orders o 
       WHERE o.driver_id = $1 AND UPPER(o.status) = 'DELIVERED'
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );
    let orders = result.rows;
    
    // Fetch items and images for each order
    for (let i = 0; i < orders.length; i++) {
      const itemsRes = await db.query(`
        SELECT oi.id, oi.product_name as name, oi.quantity, oi.price_at_order as price, p.image_url
        FROM order_items oi
        LEFT JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = $1
      `, [orders[i].id]);
      orders[i].items = itemsRes.rows;
    }

    // Fetch partners to get phone and shop name
    let partners = [];
    try {
      const AUTH_SVC = process.env.AUTH_SERVICE_URL || 'http://localhost:5056';
      const pRes = await require('axios').get(`${AUTH_SVC}/api/partners`);
      partners = pRes.data;
    } catch(e) { console.warn("Could not fetch auth service data for history:", e.message); }

    orders = orders.map(order => {
      const partner = partners.find(p => p.name === order.customer_contact) || {};
      return {
        ...order,
        customer_name: order.customer_contact,
        shop_name: partner.shop_name || order.customer_contact,
        customer_phone: partner.phone || ''
      };
    });

    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get driver earnings
router.get('/earnings', auth, async (req, res) => {
  try {
    // Basic earnings calculation based on delivered orders
    // If you have a specific commission rate, we can apply it here
    const result = await db.query(
      `SELECT COUNT(*) as total_deliveries, 
              SUM(total_amount) as total_order_value 
       FROM orders 
       WHERE driver_id = $1 AND UPPER(status) = 'DELIVERED'`,
      [req.user.id]
    );
    
    // As a placeholder, let's say driver gets flat 50 INR per delivery
    const totalDeliveries = parseInt(result.rows[0].total_deliveries) || 0;
    const estimatedEarnings = totalDeliveries * 50; 
    
    res.json({
      total_deliveries: totalDeliveries,
      total_order_value: result.rows[0].total_order_value || 0,
      estimated_earnings: estimatedEarnings
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
