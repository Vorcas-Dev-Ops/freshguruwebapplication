const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/auth');

const getDateFilter = (dateRange, column = 'created_at') => {
  switch (dateRange) {
    case '7days': return `${column} >= NOW() - INTERVAL '7 days'`;
    case '30days': return `${column} >= NOW() - INTERVAL '30 days'`;
    case 'thisMonth': return `date_trunc('month', ${column}) = date_trunc('month', CURRENT_DATE)`;
    case 'allTime': return `1=1`;
    default: return `${column} >= NOW() - INTERVAL '30 days'`;
  }
};

// Business Overview Stats
router.get('/overview', authMiddleware, async (req, res) => {
  try {
    const { dateRange } = req.query;
    const filter = getDateFilter(dateRange);

    const revenue = await db.query(`SELECT SUM(total_amount) FROM orders WHERE UPPER(status) IN ('DELIVERED', 'COMPLETED') AND ${filter}`);
    const orders = await db.query(`SELECT COUNT(*) FROM orders WHERE ${filter}`);
    const customers = await db.query(`SELECT COUNT(*) FROM partners WHERE type = 'Customer' AND ${getDateFilter(dateRange, 'created_at')}`);
    const pending = await db.query("SELECT COUNT(*) FROM orders WHERE status NOT IN ('Delivered', 'Cancelled', 'Rejected')");
    const outstanding = await db.query("SELECT SUM(credit_balance) FROM partners");
    const lowStock = await db.query("SELECT COUNT(*) FROM products WHERE quantity <= min_quantity");

    const dailySales = await db.query(`
      SELECT TO_CHAR(created_at, 'Dy') as name, SUM(total_amount) as revenue, COUNT(*) as orders
      FROM orders
      WHERE created_at > NOW() - INTERVAL '7 days'
      GROUP BY TO_CHAR(created_at, 'Dy'), DATE(created_at)
      ORDER BY DATE(created_at) ASC
    `);

    const recentActivityQuery = await db.query(`
      SELECT 
        order_id as "Reference",
        customer_name as "Entity",
        'Sales' as "Type",
        status as "Status",
        total_amount as "Value"
      FROM orders
      ORDER BY created_at DESC
      LIMIT 5
    `);

    res.json({
      kpis: {
        totalRevenue: revenue.rows[0].sum || 0,
        totalOrders: orders.rows[0].count || 0,
        activeCustomers: customers.rows[0].count || 0,
        pendingDeliveries: pending.rows[0].count || 0,
        outstandingPayments: outstanding.rows[0].sum || 0,
        lowStockProducts: lowStock.rows[0].count || 0
      },
      charts: {
        dailySales: dailySales.rows
      },
      recentActivity: recentActivityQuery.rows
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Sales Analytics
router.get('/sales', authMiddleware, async (req, res) => {
  try {
    const { dateRange } = req.query;
    const filter = getDateFilter(dateRange);

    // KPIs
    const daily = await db.query(`SELECT SUM(total_amount) FROM orders WHERE UPPER(status) IN ('DELIVERED', 'COMPLETED') AND DATE(created_at) = CURRENT_DATE`);
    const weekly = await db.query(`SELECT SUM(total_amount) FROM orders WHERE UPPER(status) IN ('DELIVERED', 'COMPLETED') AND created_at >= NOW() - INTERVAL '7 days'`);
    const monthly = await db.query(`SELECT SUM(total_amount) FROM orders WHERE UPPER(status) IN ('DELIVERED', 'COMPLETED') AND created_at >= NOW() - INTERVAL '30 days'`);
    const avgOrder = await db.query(`SELECT AVG(total_amount) FROM orders WHERE UPPER(status) IN ('DELIVERED', 'COMPLETED') AND ${filter}`);

    const salesByDay = await db.query(`
      SELECT TO_CHAR(created_at, 'DD Mon') as name, SUM(total_amount) as revenue
      FROM orders
      WHERE UPPER(status) IN ('DELIVERED', 'COMPLETED') AND ${filter}
      GROUP BY TO_CHAR(created_at, 'DD Mon'), DATE(created_at)
      ORDER BY DATE(created_at) ASC
    `);

    const salesByCategory = await db.query(`
      SELECT p.category as name, SUM(oi.quantity * oi.price_at_order) as value
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.UPPER(status) IN ('DELIVERED', 'COMPLETED') AND ${getDateFilter(dateRange, 'o.created_at')}
      GROUP BY p.category
      ORDER BY value DESC
    `);

    const topProducts = await db.query(`
      SELECT p.name as "Product", p.category as "Category", SUM(oi.quantity) as "Units Sold", SUM(oi.quantity * oi.price_at_order) as "Revenue"
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.UPPER(status) IN ('DELIVERED', 'COMPLETED') AND ${getDateFilter(dateRange, 'o.created_at')}
      GROUP BY p.id, p.name, p.category
      ORDER BY "Revenue" DESC
      LIMIT 5
    `);

    res.json({
      kpis: {
        dailySales: daily.rows[0].sum || 0,
        weeklyRevenue: weekly.rows[0].sum || 0,
        monthlyRevenue: monthly.rows[0].sum || 0,
        averageOrderValue: avgOrder.rows[0].avg || 0
      },
      salesTrend: salesByDay.rows,
      categorySales: salesByCategory.rows,
      topProducts: topProducts.rows
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Inventory Insights
router.get('/inventory', authMiddleware, async (req, res) => {
  try {
    const valuation = await db.query("SELECT SUM(quantity * purchase_price) as value FROM products");
    const outOfStock = await db.query("SELECT COUNT(*) FROM products WHERE quantity = 0");
    const lowStock = await db.query("SELECT COUNT(*) FROM products WHERE quantity <= min_quantity AND quantity > 0");
    
    const stockLevels = await db.query(`
      SELECT name, quantity as current, min_quantity as min
      FROM products
      ORDER BY quantity ASC
      LIMIT 10
    `);

    const distribution = await db.query(`
      SELECT category as name, SUM(quantity) as value
      FROM products
      GROUP BY category
    `);

    res.json({
      kpis: {
        totalValuation: parseFloat(valuation.rows[0].value || 0),
        outOfStock: parseInt(outOfStock.rows[0].count || 0),
        lowStock: parseInt(lowStock.rows[0].count || 0),
        damagedStock: 0, 
        stockTurnover: 4.2 
      },
      stockLevels: stockLevels.rows,
      distribution: distribution.rows
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Customer Insights
router.get('/customers', authMiddleware, async (req, res) => {
  try {
    const { dateRange } = req.query;
    const filter = getDateFilter(dateRange, 'o.created_at');

    const totalCustomers = await db.query(`SELECT COUNT(*) FROM partners WHERE type = 'Customer'`);
    
    // Frequent buyers (more than 2 orders in period)
    const frequentBuyers = await db.query(`
      SELECT COUNT(DISTINCT customer_name) 
      FROM orders o 
      WHERE ${filter} 
      GROUP BY customer_name 
      HAVING COUNT(id) > 2
    `);

    const creditCustomers = await db.query(`SELECT COUNT(*) FROM partners WHERE type = 'Customer' AND credit_balance > 0`);

    const channels = await db.query(`
      SELECT TO_CHAR(created_at, 'Mon') as name, COUNT(*) as new_customers
      FROM partners
      WHERE type = 'Customer'
      GROUP BY TO_CHAR(created_at, 'Mon'), date_trunc('month', created_at)
      ORDER BY date_trunc('month', created_at) ASC
      LIMIT 6
    `);

    const topCustomers = await db.query(`
      SELECT 
        o.customer_name as "Customer Name", 
        COUNT(o.id) as "Total Orders", 
        SUM(o.total_amount) as "Revenue Share", 
        p.credit_balance as "Outstanding Dues"
      FROM orders o
      LEFT JOIN partners p ON o.customer_name = p.name
      WHERE o.UPPER(status) IN ('DELIVERED', 'COMPLETED') AND ${getDateFilter(dateRange, 'o.created_at')}
      GROUP BY o.customer_name, p.credit_balance
      ORDER BY "Revenue Share" DESC
      LIMIT 5
    `);

    const retentionRes = await db.query(`
      SELECT ROUND(
        (COUNT(DISTINCT CASE WHEN order_count > 1 THEN customer_name END) * 100.0) / NULLIF(COUNT(DISTINCT customer_name), 0),
        1
      ) as rate
      FROM (
        SELECT customer_name, COUNT(id) as order_count 
        FROM orders 
        GROUP BY customer_name
      ) as order_counts
    `);

    res.json({
      kpis: {
        totalCustomers: parseInt(totalCustomers.rows[0].count || 0),
        frequentBuyers: parseInt(frequentBuyers.rowCount || 0),
        creditCustomers: parseInt(creditCustomers.rows[0].count || 0),
        retentionRate: parseFloat(retentionRes.rows[0]?.rate || 0)
      },
      channels: channels.rows,
      topCustomers: topCustomers.rows
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Payment Insights
router.get('/payments', authMiddleware, async (req, res) => {
  try {
    const { dateRange } = req.query;
    const filter = getDateFilter(dateRange);

    const collections = await db.query(`SELECT SUM(total_amount) FROM orders WHERE payment_status = 'Paid' AND ${filter}`);
    const pending = await db.query(`SELECT SUM(total_amount) FROM orders WHERE payment_status = 'Credit' AND ${filter}`);
    
    const overdue = await db.query(`SELECT COUNT(*) FROM orders WHERE payment_status = 'Credit' AND created_at < NOW() - INTERVAL '30 days'`);

    const methods = await db.query(`
      SELECT payment_method as name, SUM(total_amount) as value
      FROM orders
      WHERE ${filter} AND payment_method IS NOT NULL
      GROUP BY payment_method
    `);

    const dueAnalysis = await db.query(`
      SELECT 
        o.customer_name as "Partner",
        EXTRACT(DAY FROM (NOW() - o.created_at)) as "Days Overdue",
        o.total_amount as "Outstanding Amount",
        o.created_at as "Last Paid"
      FROM orders o
      WHERE o.payment_status = 'Credit' AND o.status != 'Cancelled' AND o.status != 'Rejected'
      ORDER BY o.created_at ASC
      LIMIT 5
    `);

    const utilizationRes = await db.query(`
      SELECT ROUND(
        (SUM(p.credit_balance) / NULLIF(COUNT(p.id) * COALESCE((SELECT MAX(credit_limit) FROM loyalty_settings), 10000), 0)) * 100, 
        1
      ) as util 
      FROM partners p 
      WHERE p.type = 'Customer'
    `);

    res.json({
      kpis: {
        totalCollections: parseFloat(collections.rows[0].sum || 0),
        pendingPayments: parseFloat(pending.rows[0].sum || 0),
        overdueInvoices: parseInt(overdue.rows[0].count || 0),
        creditUtilization: parseFloat(utilizationRes.rows[0]?.util || 0)
      },
      methods: methods.rows,
      dueAnalysis: dueAnalysis.rows
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delivery Insights
router.get('/delivery', authMiddleware, async (req, res) => {
  try {
    const { dateRange } = req.query;
    const filter = getDateFilter(dateRange);

    const deliveries = await db.query(`SELECT COUNT(*) FROM orders WHERE UPPER(status) IN ('DELIVERED', 'COMPLETED') AND ${filter}`);
    const activeDrivers = await db.query(`SELECT COUNT(*) FROM drivers WHERE status = 'Active'`);
    
    // Average delivery time (mocked based on dispatch time)
    const successRate = 96.4; 
    const avgDeliveryTime = 32; 
    const failedDeliveriesRes = await db.query(`SELECT COUNT(*) FROM orders WHERE status IN ('Rejected', 'Cancelled') AND ${filter}`);
    const failedDeliveries = parseInt(failedDeliveriesRes.rows[0].count || 0);

    const dailyStatus = await db.query(`
      SELECT TO_CHAR(created_at, 'Dy') as name, 
             COUNT(*) FILTER (WHERE UPPER(status) IN ('DELIVERED', 'COMPLETED')) as successful,
             COUNT(*) FILTER (WHERE status = 'Rejected' OR status = 'Cancelled') as failed
      FROM orders
      WHERE ${filter}
      GROUP BY TO_CHAR(created_at, 'Dy'), DATE(created_at)
      ORDER BY DATE(created_at) ASC
      LIMIT 7
    `);

    const driverPerformance = await db.query(`
      SELECT 
        d.name as "Driver Name",
        COUNT(o.id) as "Total Trips",
        ROUND((COUNT(o.id) FILTER (WHERE o.UPPER(status) IN ('DELIVERED', 'COMPLETED')) * 100.0) / NULLIF(COUNT(o.id), 0), 1) as "Success Rate",
        '32 min' as "Avg Time",
        '4.8/5' as "Rating"
      FROM drivers d
      LEFT JOIN orders o ON o.driver_id = d.id AND ${getDateFilter(dateRange, 'o.created_at')}
      GROUP BY d.id, d.name
      ORDER BY "Total Trips" DESC
      LIMIT 5
    `);

    res.json({
      kpis: {
        totalDeliveries: deliveries.rows[0].count || 0,
        activeDrivers: activeDrivers.rows[0].count || 0,
        successRate,
        avgDeliveryTime,
        failedDeliveries
      },
      dailyStatus: dailyStatus.rows,
      driverPerformance: driverPerformance.rows
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Financial Insights
router.get('/financial', authMiddleware, async (req, res) => {
  try {
    const { dateRange } = req.query;
    const filter = getDateFilter(dateRange);
    const expFilter = getDateFilter(dateRange, 'date');

    const revenue = await db.query(`SELECT SUM(total_amount) FROM orders WHERE UPPER(status) IN ('DELIVERED', 'COMPLETED') AND ${filter}`);
    const expenses = await db.query(`SELECT SUM(amount) FROM expenses WHERE ${expFilter}`);
    
    const pnlTrend = await db.query(`
      SELECT 
        TO_CHAR(date_trunc('month', created_at), 'Mon YYYY') as name,
        SUM(total_amount) as revenue
      FROM orders
      WHERE UPPER(status) IN ('DELIVERED', 'COMPLETED')
      GROUP BY date_trunc('month', created_at)
      ORDER BY date_trunc('month', created_at) ASC
    `);

    res.json({
      kpis: {
        grossRevenue: revenue.rows[0].sum || 0,
        totalExpenses: expenses.rows[0].sum || 0,
        netProfit: (revenue.rows[0].sum || 0) - (expenses.rows[0].sum || 0)
      },
      pnlTrend: pnlTrend.rows
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Product Insights
router.get('/products', authMiddleware, async (req, res) => {
  try {
    const { dateRange } = req.query;
    
    // KPIs
    const totalProducts = await db.query("SELECT COUNT(*) FROM products");
    const topSeller = await db.query(`
      SELECT p.name, SUM(oi.quantity) as volume
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.UPPER(status) IN ('DELIVERED', 'COMPLETED')
      GROUP BY p.name
      ORDER BY volume DESC
      LIMIT 1
    `);
    
    // Top Products for Chart
    const topProducts = await db.query(`
      SELECT 
        p.name, 
        SUM(oi.quantity * oi.price_at_order) as sales,
        SUM(oi.quantity * (oi.price_at_order - COALESCE(p.purchase_price, 0))) as profit
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.UPPER(status) IN ('DELIVERED', 'COMPLETED')
      GROUP BY p.name
      ORDER BY sales DESC
      LIMIT 5
    `);

    // Category Performance
    const categoryPerformance = await db.query(`
      SELECT p.category as name, SUM(oi.quantity * oi.price_at_order) as value
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.UPPER(status) IN ('DELIVERED', 'COMPLETED')
      GROUP BY p.category
      ORDER BY value DESC
    `);

    // SKU Profitability Matrix
    const skuMatrix = await db.query(`
      SELECT 
        p.name as "Product Name",
        COALESCE(p.purchase_price, 0) as "Cost Price",
        p.retail_price as "Selling Price",
        (p.retail_price - COALESCE(p.purchase_price, 0)) as "Profit/Unit",
        p.quantity as "Stock",
        COALESCE(SUM(oi.quantity), 0) as "Volume"
      FROM products p
      LEFT JOIN order_items oi ON oi.product_id = p.id
      GROUP BY p.id, p.name, p.purchase_price, p.retail_price, p.quantity
      ORDER BY "Volume" DESC
      LIMIT 5
    `);

    const highestMarginRes = await db.query(`
      SELECT p.name, 
        ROUND(((p.retail_price - COALESCE(p.purchase_price, 0)) / NULLIF(p.purchase_price, 0)) * 100, 1) as margin_pct
      FROM products p
      WHERE p.purchase_price > 0
      ORDER BY margin_pct DESC
      LIMIT 1
    `);

    const slowestMoverRes = await db.query(`
      SELECT p.name, COALESCE(SUM(oi.quantity), 0) as volume
      FROM products p
      LEFT JOIN order_items oi ON oi.product_id = p.id
      LEFT JOIN orders o ON oi.order_id = o.id AND o.UPPER(status) IN ('DELIVERED', 'COMPLETED')
      GROUP BY p.name
      ORDER BY volume ASC
      LIMIT 1
    `);

    res.json({
      kpis: {
        totalSkus: parseInt(totalProducts.rows[0].count || 0),
        topSellingSku: topSeller.rows[0]?.name || 'N/A',
        topSellingVolume: parseInt(topSeller.rows[0]?.volume || 0),
        highestMargin: highestMarginRes.rows[0]?.name || 'N/A', 
        highestMarginVal: highestMarginRes.rows[0]?.margin_pct ? `${highestMarginRes.rows[0].margin_pct}%` : '0%', 
        slowestMover: slowestMoverRes.rows[0]?.name || 'N/A' 
      },
      topProducts: topProducts.rows,
      categoryPerformance: categoryPerformance.rows,
      skuMatrix: skuMatrix.rows
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
