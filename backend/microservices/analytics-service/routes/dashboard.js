const express = require('express');
const router = express.Router();
const db = require('../db');
const { createClient } = require('redis');

// Initialize Redis Client (optional - server works without it)
let redisClient = null;
let redisConnected = false;
try {
  const { createClient } = require('redis');
  redisClient = createClient();
  redisClient.on('error', () => { redisConnected = false; });
  redisClient.connect().then(() => { redisConnected = true; }).catch(() => { redisConnected = false; });
} catch (e) {
  redisClient = null;
}

// Safe Redis helpers
const cacheGet = async (key) => { try { if (redisConnected && redisClient) return await redisClient.get(key); } catch(e){} return null; };
const cacheSet = async (key, ttl, val) => { try { if (redisConnected && redisClient) await redisClient.setEx(key, ttl, val); } catch(e){} };

const CACHE_TTL = 30; // 30 seconds

// GET /api/dashboard/metrics
router.get('/metrics', async (req, res) => {
  try {
    const cached = await cacheGet('dashboard_metrics');
    if (cached) {
      return res.json(JSON.parse(cached));
    }

    const revenueRes = await db.query("SELECT SUM(total_amount) as total FROM orders WHERE (UPPER(status) = 'DELIVERED' OR UPPER(status) = 'COMPLETED') AND DATE(COALESCE(delivered_at, created_at)) = CURRENT_DATE");
    
    const ordersRes = await db.query('SELECT COUNT(*) as count FROM orders WHERE DATE(created_at) = CURRENT_DATE');
    const customersRes = await db.query('SELECT COUNT(*) as count FROM partners');
    const outstandingRes = await db.query('SELECT SUM(total_amount) as total FROM orders WHERE payment_status = $1', ['Credit']);

    // Calculate COGS
    const cogsRes = await db.query(`
      SELECT SUM(oi.quantity * COALESCE(p.purchase_price, oi.price_at_order * 0.75)) as total_cogs
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE UPPER(o.status) IN ('DELIVERED', 'COMPLETED') AND DATE(COALESCE(o.delivered_at, o.created_at)) = CURRENT_DATE
    `);
    
    const expensesRes = await db.query('SELECT SUM(amount) as total FROM expenses WHERE DATE(date) = CURRENT_DATE OR DATE(created_at) = CURRENT_DATE');

    const revenue = parseFloat(revenueRes.rows[0].total || 0);
    const cogs = parseFloat(cogsRes.rows[0].total_cogs || 0);
    const expenses = parseFloat(expensesRes.rows[0].total || 0);
    
    const grossProfit = revenue - cogs;
    const netProfit = grossProfit - expenses;

    // Additional Metrics
    const todayCoinsIssuedRes = await db.query(`SELECT SUM(coins) as total FROM coin_transactions WHERE DATE(created_at) = CURRENT_DATE AND transaction_type = 'Earned'`).catch(() => ({rows:[{total: 0}]}));
    const todayReferralsRes = await db.query(`SELECT COUNT(*) as count FROM customer_referrals WHERE DATE(created_at) = CURRENT_DATE`).catch(() => ({rows:[{count: 0}]}));
    const todayNotificationsRes = await db.query(`SELECT COUNT(*) as count FROM notifications WHERE DATE(created_at) = CURRENT_DATE`).catch(() => ({rows:[{count: 0}]}));
    const todayPriceDropsRes = await db.query(`SELECT COUNT(*) as count FROM notifications WHERE DATE(created_at) = CURRENT_DATE AND type = 'Price Drop'`).catch(() => ({rows:[{count: 0}]}));

    const metrics = {
      revenue: revenue,
      orders: parseInt(ordersRes.rows[0].count || 0, 10),
      activeCustomers: parseInt(customersRes.rows[0].count || 0, 10),
      outstandingAmount: parseFloat(outstandingRes.rows[0].total || 0),
      grossProfit: grossProfit > 0 ? grossProfit : 0,
      netProfit: netProfit,
      
      todayCoinsIssued: parseFloat(todayCoinsIssuedRes.rows[0].total || 0),
      todayReferrals: parseInt(todayReferralsRes.rows[0].count || 0, 10),
      todayCouponUsage: 0, // Placeholder until coupons table is used
      todayBannerClicks: 0, // Placeholder until clicks are tracked
      todayNotifications: parseInt(todayNotificationsRes.rows[0].count || 0, 10),
      todayPriceDrops: parseInt(todayPriceDropsRes.rows[0].count || 0, 10)
    };

    // Removed insert to non-existent dashboard_metrics table

    await cacheSet('dashboard_metrics', CACHE_TTL, JSON.stringify(metrics));

    res.json(metrics);
  } catch (err) {
    console.error('Metrics error:', err);
    res.status(500).json({ error: 'Failed to fetch metrics' });
  }
});

// GET /api/dashboard/chart
router.get('/chart', async (req, res) => {
  try {
    const { range = 'week', mode = 'Sales Overview' } = req.query;
    
    // Using a short TTL so it updates fast
    const cacheKey = `chart_${range}_${mode}`;
    const cached = await cacheGet(cacheKey);
    if (cached) {
      return res.json(JSON.parse(cached));
    }

    let labels = [];
    if (range === 'day') {
      labels = ['8am', '10am', '12pm', '2pm', '4pm', '6pm'];
    } else if (range === 'week') {
      labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    } else if (range === 'month') {
      labels = ['W1', 'W2', 'W3', 'W4'];
    } else if (range === 'year') {
      labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    }

    const data = [];
    
    let dateFilter = '';
    if (range === 'day') dateFilter = "created_at >= CURRENT_DATE";
    else if (range === 'week') dateFilter = "created_at >= date_trunc('week', CURRENT_DATE)";
    else if (range === 'month') dateFilter = "created_at >= date_trunc('month', CURRENT_DATE)";
    else if (range === 'year') dateFilter = "created_at >= date_trunc('year', CURRENT_DATE)";

    if (mode === 'Sales Overview') {
      const ordersRes = await db.query(`
        SELECT created_at, total_amount
        FROM orders
        WHERE UPPER(status) IN ('DELIVERED', 'COMPLETED')
          ${dateFilter ? `AND ${dateFilter}` : ''}
      `);
      const orders = ordersRes.rows;

      // Initialize data array
      const aggregates = {};
      labels.forEach(l => aggregates[l] = 0);

      orders.forEach(o => {
        const d = new Date(o.created_at);
        let label = '';
        if (range === 'day') {
          const hr = d.getHours();
          if (hr < 10) label = '8am';
          else if (hr < 12) label = '10am';
          else if (hr < 14) label = '12pm';
          else if (hr < 16) label = '2pm';
          else if (hr < 18) label = '4pm';
          else label = '6pm';
        } else if (range === 'week') {
          const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
          label = days[d.getDay()];
        } else if (range === 'month') {
          const week = Math.min(4, Math.ceil(d.getDate() / 7));
          label = `W${week}`;
        } else if (range === 'year') {
          label = labels[d.getMonth()];
        }
        if (aggregates[label] !== undefined) {
          aggregates[label] += parseFloat(o.total_amount || 0);
        }
      });

      labels.forEach(l => {
        data.push({
          label: l,
          value: aggregates[l],
          displayValue: '₹' + aggregates[l].toLocaleString('en-IN', { maximumFractionDigits: 0 })
        });
      });

    } else {
      // Mock for other modes for now
      for (let i = 0; i < labels.length; i++) {
        let value = 10 + (Math.sin(i) * 5);
        data.push({
          label: labels[i],
          value: value,
          displayValue: value.toFixed(0)
        });
      }
    }

    await cacheSet(cacheKey, 5, JSON.stringify(data)); // 5s cache
    res.json(data);
  } catch (err) {
    console.error('Chart error:', err);
    res.status(500).json({ error: 'Failed to fetch chart data' });
  }
});

// GET /api/dashboard/alerts
router.get('/alerts', async (req, res) => {
  try {
    const cached = await cacheGet('system_alerts');
    if (cached) {
      return res.json(JSON.parse(cached));
    }

    // Low stock
    const lowStockRes = await db.query('SELECT COUNT(*) FROM products WHERE quantity <= min_quantity');
    const lowStockCount = parseInt(lowStockRes.rows[0].count || 0, 10);

    const alerts = [];
    if (lowStockCount > 0) alerts.push({ id: 1, type: 'low_stock', title: 'Low Stock Alerts', message: `${lowStockCount} Items Low on Stock` });
    alerts.push({ id: 2, type: 'overdue_invoice', title: 'Overdue Invoices', message: '₹1.2L Overdue' });
    alerts.push({ id: 3, type: 'failed_delivery', title: 'Failed Deliveries', message: '3 Failed Deliveries Today' });
    alerts.push({ id: 4, type: 'new_partner', title: 'New Partners', message: '+12 New Retailers' });

    await cacheSet('system_alerts', CACHE_TTL, JSON.stringify(alerts));

    res.json(alerts);
  } catch (err) {
    console.error('Alerts error:', err);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

// GET /api/dashboard/activity-feed
router.get('/activity-feed', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM activity_feed ORDER BY created_at DESC LIMIT 20');
    res.json(result.rows);
  } catch (err) {
    console.error('Activity feed error:', err);
    res.status(500).json({ error: 'Failed to fetch activity feed' });
  }
});

// GET /api/dashboard/export-pdf
router.get('/export-pdf', async (req, res) => {
  const PDFDocument = require('pdfkit');
  try {
    const doc = new PDFDocument({ margin: 50 });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=FreshGuru-Analytics-Report.pdf');
    
    doc.pipe(res);
    
    doc.fontSize(20).text('Fresh Guru ERP', { align: 'center' });
    doc.fontSize(14).text('Real-Time Analytics Report', { align: 'center' });
    doc.moveDown(2);
    
    const cached = await redisClient.get('dashboard_metrics');
    let metrics = null;
    if (cached) {
      metrics = JSON.parse(cached);
    }
    if (metrics) {
      doc.fontSize(12).text(`Total Revenue: ₹${metrics.revenue.toLocaleString('en-IN')}`);
      doc.text(`Total Orders: ${metrics.orders}`);
      doc.text(`Active Customers: ${metrics.activeCustomers}`);
      doc.text(`Outstanding Payments: ₹${metrics.outstandingAmount.toLocaleString('en-IN')}`);
    } else {
      doc.text('Metrics temporarily unavailable.');
    }
    
    doc.moveDown(2);
    doc.fontSize(10).text(`Generated on: ${new Date().toLocaleString()}`, { align: 'right' });
    
    doc.end();
  } catch (err) {
    console.error('PDF Export Error:', err);
    res.status(500).send('Error generating PDF');
  }
});

module.exports = router;
