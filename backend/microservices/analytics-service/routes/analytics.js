const express = require('express');
const router = express.Router();
const db = require('../db');

// Utility to get today's date string
const getTodayDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// GET /api/analytics/sales-metrics
router.get('/sales-metrics', async (req, res) => {
  try {
    const today = getTodayDate();
    
    // Calculate Daily Sales (Paid orders only)
    const dailyRes = await db.query(
      `SELECT COALESCE(SUM(CASE WHEN payment_method = 'COD' THEN COALESCE(collected_amount, 0) ELSE total_amount END), 0) as total, COUNT(*) as count 
       FROM orders WHERE DATE(created_at) = $1 AND (payment_status = 'Paid' OR (payment_method = 'COD' AND COALESCE(collected_amount, 0) > 0))`,
      [today]
    );
    const dailySales = parseFloat(dailyRes.rows[0].total);

    // Calculate Weekly Sales (Last 7 days, Paid only)
    const weeklyRes = await db.query(
      `SELECT COALESCE(SUM(CASE WHEN payment_method = 'COD' THEN COALESCE(collected_amount, 0) ELSE total_amount END), 0) as total 
       FROM orders WHERE created_at >= NOW() - INTERVAL '7 days' AND (payment_status = 'Paid' OR (payment_method = 'COD' AND COALESCE(collected_amount, 0) > 0))`
    );
    const weeklySales = parseFloat(weeklyRes.rows[0].total);

    // Calculate Monthly Sales (Paid only)
    const monthlyRes = await db.query(
      `SELECT COALESCE(SUM(CASE WHEN payment_method = 'COD' THEN COALESCE(collected_amount, 0) ELSE total_amount END), 0) as total 
       FROM orders WHERE created_at >= date_trunc('month', CURRENT_DATE) AND (payment_status = 'Paid' OR (payment_method = 'COD' AND COALESCE(collected_amount, 0) > 0))`
    );
    const monthlySales = parseFloat(monthlyRes.rows[0].total);

    // Average Order Value (Paid only)
    const aovRes = await db.query(
      "SELECT COALESCE(AVG(total_amount), 0) as aov FROM orders WHERE payment_status = 'Paid'"
    );
    const aov = parseFloat(aovRes.rows[0].aov);

    // Mock growth rates - ideally these would be calculated by comparing previous periods. 
    // We'll calculate actual growth for daily, weekly, and monthly.
    const prevDailyRes = await db.query(
      `SELECT COALESCE(SUM(CASE WHEN payment_method = 'COD' THEN COALESCE(collected_amount, 0) ELSE total_amount END), 0) as total 
       FROM orders WHERE DATE(created_at) = $1 - INTERVAL '1 day' AND (payment_status = 'Paid' OR (payment_method = 'COD' AND COALESCE(collected_amount, 0) > 0))`,
      [today]
    );
    const prevDaily = parseFloat(prevDailyRes.rows[0].total) || 1; // avoid division by zero
    const dailyGrowth = ((dailySales - prevDaily) / prevDaily) * 100;

    const prevWeeklyRes = await db.query(
      `SELECT COALESCE(SUM(CASE WHEN payment_method = 'COD' THEN COALESCE(collected_amount, 0) ELSE total_amount END), 0) as total 
       FROM orders WHERE created_at >= NOW() - INTERVAL '14 days' AND created_at < NOW() - INTERVAL '7 days' AND (payment_status = 'Paid' OR (payment_method = 'COD' AND COALESCE(collected_amount, 0) > 0))`
    );
    const prevWeekly = parseFloat(prevWeeklyRes.rows[0].total) || 1;
    const weeklyGrowth = ((weeklySales - prevWeekly) / prevWeekly) * 100;

    const prevMonthlyRes = await db.query(
      `SELECT COALESCE(SUM(CASE WHEN payment_method = 'COD' THEN COALESCE(collected_amount, 0) ELSE total_amount END), 0) as total 
       FROM orders WHERE created_at >= date_trunc('month', CURRENT_DATE) - INTERVAL '1 month' AND created_at < date_trunc('month', CURRENT_DATE) AND (payment_status = 'Paid' OR (payment_method = 'COD' AND COALESCE(collected_amount, 0) > 0))`
    );
    const prevMonthly = parseFloat(prevMonthlyRes.rows[0].total) || 1;
    const monthlyGrowth = ((monthlySales - prevMonthly) / prevMonthly) * 100;

    res.json({
      dailySales,
      weeklySales,
      monthlySales,
      aov,
      dailyGrowth: parseFloat(dailyGrowth.toFixed(1)),
      weeklyGrowth: parseFloat(weeklyGrowth.toFixed(1)),
      monthlyGrowth: parseFloat(monthlyGrowth.toFixed(1))
    });
  } catch (err) {
    console.error('Error fetching sales metrics:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /api/analytics/revenue-graph
router.get('/revenue-graph', async (req, res) => {
  try {
    // Calculate weekly revenue over the past 4 weeks
    const data = [];
    for (let i = 3; i >= 0; i--) {
      const res = await db.query(`
        SELECT COALESCE(SUM(CASE WHEN payment_method = 'COD' THEN COALESCE(collected_amount, 0) ELSE total_amount END), 0) as actual 
        FROM orders 
        WHERE created_at >= date_trunc('week', NOW() - INTERVAL '${i} weeks') 
          AND created_at < date_trunc('week', NOW() - INTERVAL '${i - 1} weeks') 
          AND (payment_status = 'Paid' OR (payment_method = 'COD' AND COALESCE(collected_amount, 0) > 0))
      `);
      // Target can be an arbitrary goal (e.g. 50000) or derived from historical data. We'll use a fixed +10% target for demonstration.
      const actual = parseFloat(res.rows[0].actual);
      data.push({
        week: `Week ${4 - i}`,
        actual: actual,
        target: actual === 0 ? 10000 : actual * 1.1 
      });
    }
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /api/analytics/category-revenue
router.get('/category-revenue', async (req, res) => {
  try {
    const range = req.query.range || 'week'; // day, week, month, year
    let timeFilter = "AND o.created_at >= NOW() - INTERVAL '7 days'";
    if (range === 'day') timeFilter = "AND DATE(o.created_at) = CURRENT_DATE";
    if (range === 'month') timeFilter = "AND o.created_at >= date_trunc('month', CURRENT_DATE)";
    if (range === 'year') timeFilter = "AND o.created_at >= date_trunc('year', CURRENT_DATE)";

    const query = `
      SELECT 
        p.category, 
        SUM(oi.quantity * COALESCE(oi.price_at_order, p.retail_price)) as revenue
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE UPPER(o.status) IN ('DELIVERED', 'COMPLETED') ${timeFilter}
      GROUP BY p.category
      ORDER BY revenue DESC
    `;
    const result = await db.query(query);

    const colors = ['#10b981', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];
    const data = result.rows.map((row, i) => ({
      category: row.category || 'Uncategorized',
      revenue: parseFloat(row.revenue) || 0,
      fill: colors[i % colors.length]
    }));

    res.json(data);
  } catch (err) {
    console.error('Error fetching category revenue:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /api/analytics/top-products
router.get('/top-products', async (req, res) => {
  try {
    const query = `
      SELECT 
        p.id, p.name, p.category, 
        SUM(oi.quantity) as "unitsSold", 
        SUM(oi.quantity * COALESCE(oi.price_at_order, p.retail_price)) as revenue,
        p.purchase_price as "purchasePrice",
        p.retail_price as "retailPrice"
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.payment_status = 'Paid'
      GROUP BY p.id
      ORDER BY "unitsSold" DESC
      LIMIT 5
    `;
    const result = await db.query(query);
    const data = result.rows.map(row => {
      const revenue = parseFloat(row.revenue);
      const cost = parseFloat(row.unitsSold) * parseFloat(row.purchasePrice || 0);
      let margin = 0;
      if (revenue > 0) {
        margin = ((revenue - cost) / revenue) * 100;
      }
      return {
        id: row.id,
        name: row.name,
        category: row.category,
        unitsSold: parseInt(row.unitsSold),
        revenue: revenue,
        margin: parseFloat(margin.toFixed(1))
      };
    });
    res.json(data);
  } catch (err) {
    console.error('Error fetching top products:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

module.exports = router;
