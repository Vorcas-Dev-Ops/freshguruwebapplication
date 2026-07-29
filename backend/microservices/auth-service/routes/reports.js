const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/:type', async (req, res) => {
  const { type } = req.params;
  try {
    let query = '';
    switch (type) {
      case 'credit-partners':
        query = `
          SELECT 
            name as label, 
            credit_balance as value
          FROM partners 
          WHERE credit_balance > 0
          ORDER BY credit_balance DESC`;
        break;
      case 'loyalty-report':
        query = `
          SELECT 
            name as label, 
            loyalty_points as value
          FROM partners 
          WHERE loyalty_points > 0
          ORDER BY loyalty_points DESC`;
        break;
      case 'customer-history':
        // NOTE: orders are in order-service. 
        // This report requires fetching from order-service. 
        // We will just return 0 to avoid cross DB query failure for now.
        return res.json([]);
      case 'driver-performance':
        // Needs orders from order-service
        return res.json([]);
      case 'credit-utilization':
        query = `
          SELECT 
            name as label, 
            credit_balance as value
          FROM partners 
          WHERE credit_balance > 0
          ORDER BY credit_balance DESC`;
        break;
      default:
        return res.status(400).json({ message: 'Invalid auth report type' });
    }
    if (query) {
      const result = await db.query(query);
      return res.json(result.rows);
    }
  } catch (err) {
    console.error('Auth Report Error:', err);
    res.status(500).json({ message: 'Error generating auth report' });
  }
});

module.exports = router;
