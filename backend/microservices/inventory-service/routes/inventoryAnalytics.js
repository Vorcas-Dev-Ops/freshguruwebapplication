const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/inventory/analytics/metrics
router.get('/metrics', async (req, res) => {
  try {
    // Total Stock Value
    const stockRes = await db.query(
      "SELECT COALESCE(SUM(quantity * purchase_price), 0) as total_value FROM products WHERE enabled = true"
    );
    const totalStockValue = parseFloat(stockRes.rows[0].total_value);

    // Out of Stock Items
    const outOfStockRes = await db.query(
      "SELECT COUNT(*) as count FROM products WHERE quantity <= 0 AND enabled = true"
    );
    const outOfStock = parseInt(outOfStockRes.rows[0].count);

    // Low Stock Items
    const lowStockRes = await db.query(
      "SELECT COUNT(*) as count FROM products WHERE quantity > 0 AND quantity <= min_order_qty AND enabled = true"
    );
    const lowStock = parseInt(lowStockRes.rows[0].count);

    res.json({
      totalStockValue,
      outOfStock,
      lowStock,
      damagedValue: 12450, // Mocked for UI
      stockTurnover: 4.2, // Mocked turnover rate
      valueGrowth: 5.2
    });
  } catch (err) {
    console.error('Error fetching inventory metrics:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /api/inventory/analytics/stock-monitoring
router.get('/stock-monitoring', async (req, res) => {
  try {
    const query = `
      SELECT name, quantity as current, min_quantity as threshold
      FROM products
      WHERE enabled = true
      ORDER BY (quantity::float / NULLIF(min_quantity, 0)) ASC
      LIMIT 5
    `;
    const result = await db.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching stock monitoring:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /api/inventory/analytics/distribution
router.get('/distribution', async (req, res) => {
  try {
    const query = `
      SELECT category as name, SUM(quantity) as value
      FROM products
      WHERE enabled = true
      GROUP BY category
      ORDER BY value DESC
    `;
    const result = await db.query(query);
    const colors = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899'];
    const data = result.rows.map((row, i) => ({
      name: row.name || 'Uncategorized',
      value: parseInt(row.value) || 0,
      fill: colors[i % colors.length]
    }));
    res.json(data);
  } catch (err) {
    console.error('Error fetching inventory distribution:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /api/inventory/analytics/movements
router.get('/movements', async (req, res) => {
  try {
    const query = `
      SELECT 
        id, name as product, 
        'Main Hub' as warehouse, 
        (quantity + sales_count) as in, 
        sales_count as out,
        sales_count as sold
      FROM products
      WHERE enabled = true
      ORDER BY sales_count DESC
      LIMIT 5
    `;
    const result = await db.query(query);
    const data = result.rows.map(row => {
      let turnoverStr = 'Low';
      const sold = parseInt(row.sold);
      if (sold > 1000) turnoverStr = 'Very High';
      else if (sold > 500) turnoverStr = 'High';
      else if (sold > 100) turnoverStr = 'Medium';
      
      return {
        id: row.id,
        product: row.product,
        warehouse: row.warehouse,
        in: parseInt(row.in),
        out: parseInt(row.out),
        turnover: `${turnoverStr} (${sold > 0 ? (sold / 100).toFixed(1) : 0}x)`
      };
    });
    res.json(data);
  } catch (err) {
    console.error('Error fetching inventory movements:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /api/inventory/analytics/alerts
router.get('/alerts', async (req, res) => {
  try {
    const query = `
      SELECT id, name, quantity, min_quantity
      FROM products
      WHERE enabled = true AND quantity <= min_quantity
      ORDER BY quantity ASC
      LIMIT 3
    `;
    const result = await db.query(query);
    const data = result.rows.map((row, idx) => {
      let severity = 'Info';
      let dateStr = 'Action Required';
      if (row.quantity === 0) {
        severity = 'Critical';
        dateStr = 'Immediate';
      } else if (row.quantity < row.min_quantity / 2) {
        severity = 'High';
        dateStr = 'Predicted: 2 days';
      }
      return {
        id: idx + 1,
        message: row.quantity === 0 ? `${row.name} is OUT OF STOCK` : `${row.name} stock is below minimum threshold (${row.quantity} < ${row.min_quantity})`,
        severity,
        date: dateStr
      };
    });
    res.json(data);
  } catch (err) {
    console.error('Error fetching inventory alerts:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

module.exports = router;
