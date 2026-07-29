const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/:type', async (req, res) => {
  const { type } = req.params;
  try {
    let query = '';
    switch (type) {
      case 'current-stock':
        query = `
          SELECT 
            name as label, 
            quantity as qty,
            unit,
            purchase_price as rate,
            (quantity * purchase_price) as value
          FROM products 
          ORDER BY value DESC`;
        break;
      case 'low-stock':
        query = `
          SELECT 
            name as label, 
            quantity as qty,
            min_quantity as min
          FROM products 
          WHERE quantity <= min_quantity
          ORDER BY quantity ASC`;
        break;
      case 'inventory-valuation':
        query = `
          SELECT 
            category as label, 
            SUM(quantity * purchase_price) as value
          FROM products 
          GROUP BY category 
          ORDER BY value DESC`;
        break;
      case 'gst-summary':
        query = `
          SELECT 
            tax_type as label, 
            SUM(quantity * retail_price * 0.05) as tax_value
          FROM products 
          GROUP BY tax_type`;
        break;
      case 'hsn-reports':
        query = `
          SELECT 
            hsn as label, 
            SUM(quantity) as stock,
            SUM(quantity * retail_price) as valuation
          FROM products 
          GROUP BY hsn`;
        break;
      case 'damaged-stock':
        query = `
          SELECT 
            name as label, 
            0 as qty,
            'N/A' as reason
          FROM products 
          LIMIT 0`;
        break;
      case 'stock-movement':
        // Requires order_items from order-service
        return res.json([]);
      default:
        return res.status(400).json({ message: 'Invalid inventory report type' });
    }
    if (query) {
      const result = await db.query(query);
      return res.json(result.rows);
    }
  } catch (err) {
    console.error('Inventory Report Error:', err);
    res.status(500).json({ message: 'Error generating inventory report' });
  }
});

module.exports = router;
