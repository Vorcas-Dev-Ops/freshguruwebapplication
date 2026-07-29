const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/:type', async (req, res) => {
  const { type } = req.params;
  try {
    let query = '';
    switch (type) {
      case 'expense-summary':
        query = `
          SELECT 
            category as label, 
            SUM(amount) as value
          FROM expenses 
          GROUP BY category 
          ORDER BY value DESC`;
        break;
      case 'supplier-purchases':
        query = `
          SELECT 
            added_by as label, 
            SUM(amount) as value,
            COUNT(id) as count
          FROM expenses 
          WHERE category = 'Inventory'
          GROUP BY added_by 
          ORDER BY value DESC`;
        break;
      case 'daily-purchases':
        query = `
          SELECT 
            TO_CHAR(date, 'DD Mon YYYY') as label, 
            SUM(amount) as value
          FROM expenses 
          WHERE category = 'Inventory'
          GROUP BY TO_CHAR(date, 'DD Mon YYYY'), date
          ORDER BY date DESC 
          LIMIT 30`;
        break;
      case 'purchase-history':
        query = `
          SELECT 
            TO_CHAR(date, 'DD/MM/YYYY') as label, 
            description as entity,
            amount as value,
            added_by as user
          FROM expenses 
          WHERE category = 'Inventory'
          ORDER BY date DESC`;
        break;
      case 'profit-loss':
        // Requires orders from order-service
        return res.json([]);
      case 'cash-flow':
        query = `
          SELECT 
            TO_CHAR(date, 'DD/MM') as label,
            SUM(CASE WHEN category = 'Inventory' THEN -amount ELSE amount END) as value
          FROM expenses
          GROUP BY TO_CHAR(date, 'DD/MM'), date
          ORDER BY date DESC
          LIMIT 15`;
        break;
      case 'balance-sheet':
        // Requires multiple services
        return res.json([]);
      default:
        return res.status(400).json({ message: 'Invalid finance report type' });
    }
    if (query) {
      const result = await db.query(query);
      return res.json(result.rows);
    }
  } catch (err) {
    console.error('Finance Report Error:', err);
    res.status(500).json({ message: 'Error generating finance report' });
  }
});

module.exports = router;
