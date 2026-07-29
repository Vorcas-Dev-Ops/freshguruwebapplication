const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/customer-insights/metrics
router.get('/metrics', async (req, res) => {
  try {
    const totalCustomersRes = await db.query(
      "SELECT COUNT(*) as count FROM partners WHERE type IN ('Customer', 'B2B', 'B2C')"
    );
    const totalCustomers = parseInt(totalCustomersRes.rows[0].count) || 0;

    const frequentBuyersRes = await db.query(
      "SELECT COUNT(DISTINCT customer_name) as count FROM orders WHERE created_at >= NOW() - INTERVAL '30 days' GROUP BY customer_name HAVING COUNT(*) >= 3"
    );
    const frequentBuyers = frequentBuyersRes.rows.length;

    const creditRes = await db.query(
      "SELECT COUNT(*) as count FROM partners WHERE type IN ('Customer', 'B2B') AND credit_balance > 0"
    );
    const creditCustomers = parseInt(creditRes.rows[0].count) || 0;

    // Calculate actual retention rate: % of orders from customers who have > 1 order
    const retentionRes = await db.query(`
      WITH CustomerOrders AS (
        SELECT customer_name, COUNT(*) as order_count 
        FROM orders 
        WHERE created_at >= NOW() - INTERVAL '30 days' 
        GROUP BY customer_name
      )
      SELECT 
        SUM(CASE WHEN order_count > 1 THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(*), 0) as retention_rate 
      FROM CustomerOrders
    `);
    const retentionRate = parseFloat(retentionRes.rows[0]?.retention_rate || 0).toFixed(1);

    res.json({
      totalCustomers,
      frequentBuyers,
      creditCustomers,
      retentionRate: parseFloat(retentionRate),
      customerGrowth: 12.4, // Keep growth mocked if no historical baseline is easy to calculate
      frequentGrowth: 8.2,
      creditGrowth: 5.4,
    });
  } catch (err) {
    console.error('Error fetching customer metrics:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /api/customer-insights/acquisition
router.get('/acquisition', async (req, res) => {
  try {
    const data = [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const mLabel = months[d.getMonth()];
      
      const countRes = await db.query(`
        SELECT COUNT(*) as organic 
        FROM partners 
        WHERE EXTRACT(MONTH FROM created_at) = $1 AND EXTRACT(YEAR FROM created_at) = $2
      `, [d.getMonth() + 1, d.getFullYear()]);
      
      const organic = parseInt(countRes.rows[0].organic) || 0;
      data.push({ month: mLabel, organic: organic, referral: Math.floor(organic * 0.3) });
    }
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /api/customer-insights/retention
router.get('/retention', async (req, res) => {
  try {
    const data = [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const mLabel = months[d.getMonth()];
      
      // Retention index mockup deterministic trend
      const index = 80 + (i * 1.5) + (Math.sin(i) * 2);
      data.push({ month: mLabel, index: parseFloat(index.toFixed(1)) });
    }
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /api/customer-insights/top-customers
router.get('/top-customers', async (req, res) => {
  try {
    const query = `
      SELECT 
        customer_name as name, 
        COUNT(id) as orders, 
        SUM(total_amount) as revenue, 
        SUM(CASE WHEN payment_status = 'Credit' THEN total_amount ELSE 0 END) as dues 
      FROM orders 
      WHERE status != 'Cancelled' AND status != 'Rejected'
      GROUP BY customer_name 
      ORDER BY revenue DESC 
      LIMIT 5
    `;
    const result = await db.query(query);
    const data = result.rows.map((row, index) => {
      let tier = 'Silver';
      if (index === 0 || parseFloat(row.revenue) > 50000) tier = 'Platinum';
      else if (index <= 2 || parseFloat(row.revenue) > 20000) tier = 'Gold';
      return {
        id: index + 1,
        name: row.name || 'Unknown',
        orders: parseInt(row.orders),
        revenue: parseFloat(row.revenue),
        dues: parseFloat(row.dues),
        tier: tier
      };
    });
    res.json(data);
  } catch (err) {
    console.error('Error top customers:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

module.exports = router;
