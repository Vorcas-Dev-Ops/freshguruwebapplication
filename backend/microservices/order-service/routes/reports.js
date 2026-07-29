const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/:type', async (req, res) => {
  const { type } = req.params;
  try {
    let query = '';
    switch (type) {
      case 'daily-sales':
        query = `
          SELECT 
            TO_CHAR(created_at, 'DD Mon YYYY') as label, 
            SUM(total_amount) as value,
            COUNT(id) as count
          FROM orders 
          WHERE status NOT IN ('Rejected', 'Cancelled')
          GROUP BY TO_CHAR(created_at, 'DD Mon YYYY'), DATE(created_at)
          ORDER BY DATE(created_at) DESC 
          LIMIT 30`;
        break;
      case 'weekly-sales':
        query = `
          SELECT 
            'Week ' || TO_CHAR(created_at, 'WW, YYYY') as label, 
            SUM(total_amount) as value,
            COUNT(id) as count
          FROM orders 
          WHERE status NOT IN ('Rejected', 'Cancelled')
          GROUP BY TO_CHAR(created_at, 'WW, YYYY'), DATE_TRUNC('week', created_at)
          ORDER BY DATE_TRUNC('week', created_at) DESC 
          LIMIT 12`;
        break;
      case 'monthly-revenue':
        query = `
          SELECT 
            TO_CHAR(created_at, 'Mon YYYY') as label, 
            SUM(total_amount) as value
          FROM orders 
          WHERE status != 'Rejected'
          GROUP BY TO_CHAR(created_at, 'Mon YYYY'), DATE_TRUNC('month', created_at)
          ORDER BY DATE_TRUNC('month', created_at) DESC`;
        break;
      case 'product-sales':
        query = `
          SELECT 
            product_name as label, 
            SUM(quantity) as units,
            SUM(quantity * price_at_order) as value
          FROM order_items 
          GROUP BY product_name 
          ORDER BY value DESC 
          LIMIT 50`;
        break;
      case 'partner-sales':
        query = `
          SELECT 
            customer_name as label, 
            COUNT(id) as count,
            SUM(total_amount) as value
          FROM orders 
          WHERE status != 'Rejected'
          GROUP BY customer_name 
          ORDER BY value DESC 
          LIMIT 50`;
        break;
      case 'category-sales':
        // Requires products from inventory. Since this is in order-service,
        // it cannot join products. Return empty or fetch via Axios.
        return res.json([]);
      case 'delivered-orders':
        query = `
          SELECT 
            order_id as label, 
            customer_name as entity,
            TO_CHAR(created_at, 'DD/MM HH:MI AM') as time,
            total_amount as value
          FROM orders 
          WHERE status = 'Delivered'
          ORDER BY created_at DESC 
          LIMIT 100`;
        break;
      case 'failed-deliveries':
        query = `
          SELECT 
            order_id as label, 
            customer_name as entity,
            TO_CHAR(created_at, 'DD/MM HH:MI AM') as time,
            total_amount as value
          FROM orders 
          WHERE status IN ('Rejected', 'Cancelled')
          ORDER BY created_at DESC 
          LIMIT 100`;
        break;
      case 'top-selling':
        query = `
          SELECT 
            product_name as label, 
            SUM(quantity) as units,
            SUM(quantity * price_at_order) as value
          FROM order_items 
          GROUP BY product_name 
          ORDER BY units DESC 
          LIMIT 10`;
        break;
      case 'partner-statements':
        query = `
          SELECT 
            customer_name as label, 
            SUM(total_amount) as value,
            COUNT(id) as count
          FROM orders 
          GROUP BY customer_name 
          ORDER BY value DESC`;
        break;
      case 'paid-invoices':
        query = `
          SELECT 
            order_id as label, 
            customer_name as entity,
            total_amount as value,
            'Paid' as status
          FROM orders 
          WHERE status = 'Delivered'
          ORDER BY created_at DESC`;
        break;
      case 'pending-payments':
        query = `
          SELECT 
            order_id as label, 
            customer_name as entity,
            total_amount as value,
            status
          FROM orders 
          WHERE status NOT IN ('Delivered', 'Cancelled', 'Rejected')
          ORDER BY created_at DESC`;
        break;
      case 'overdue-payments':
        query = `
          SELECT 
            order_id as label, 
            customer_name as entity,
            total_amount as value,
            'Overdue' as status
          FROM orders 
          WHERE status = 'Out for Delivery' AND created_at < NOW() - INTERVAL '2 days'
          ORDER BY created_at ASC`;
        break;
      case 'tax-collected':
        query = `
          SELECT 
            TO_CHAR(created_at, 'Mon YYYY') as label, 
            SUM(total_amount * 0.05) as tax_value
          FROM orders 
          WHERE status = 'Delivered'
          GROUP BY TO_CHAR(created_at, 'Mon YYYY'), DATE_TRUNC('month', created_at)
          ORDER BY DATE_TRUNC('month', created_at) DESC`;
        break;
      case 'delivery-delays':
        query = `
          SELECT 
            order_id as label, 
            customer_name as entity,
            'Delayed' as reason,
            total_amount as value
          FROM orders 
          WHERE status = 'Out for Delivery' AND created_at < NOW() - INTERVAL '4 hours'`;
        break;
      case 'qr-history':
        query = `
          SELECT 
            order_id as label, 
            customer_name as entity,
            'UPI/QR' as method,
            total_amount as value
          FROM orders 
          WHERE status = 'Delivered'
          LIMIT 50`;
        break;
      case 'delivery-adjustments':
        query = `
          SELECT 
            order_id as label, 
            customer_name as entity,
            'Qty Changed' as reason,
            total_amount as value
          FROM orders 
          WHERE status = 'Delivered'
          LIMIT 50`;
        break;
      case 'revenue-summary':
        query = `
          SELECT 
            TO_CHAR(created_at, 'Mon YYYY') as label, 
            SUM(total_amount) as value
          FROM orders 
          WHERE status = 'Delivered'
          GROUP BY TO_CHAR(created_at, 'Mon YYYY'), DATE_TRUNC('month', created_at)
          ORDER BY DATE_TRUNC('month', created_at) DESC`;
        break;
      default:
        return res.status(400).json({ message: 'Invalid order report type' });
    }
    if (query) {
      const result = await db.query(query);
      return res.json(result.rows);
    }
  } catch (err) {
    console.error('Order Report Error:', err);
    res.status(500).json({ message: 'Error generating order report' });
  }
});

module.exports = router;
