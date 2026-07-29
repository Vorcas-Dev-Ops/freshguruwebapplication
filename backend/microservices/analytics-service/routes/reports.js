const express = require('express');
const router = express.Router();
const axios = require('axios');
const authMiddleware = require('../middleware/auth');

const ORDER_SVC = process.env.ORDER_SERVICE_URL || 'http://localhost:5053';
const INV_SVC = process.env.INVENTORY_SERVICE_URL || 'http://localhost:5052'; 
const FIN_SVC = process.env.FINANCE_SERVICE_URL || 'http://localhost:5054';
const AUTH_SVC = process.env.AUTH_SERVICE_URL || 'http://localhost:5051';

const ROUTING = {
  'daily-sales': ORDER_SVC,
  'weekly-sales': ORDER_SVC,
  'monthly-revenue': ORDER_SVC,
  'product-sales': ORDER_SVC,
  'partner-sales': ORDER_SVC,
  'category-sales': ORDER_SVC,
  'delivered-orders': ORDER_SVC,
  'failed-deliveries': ORDER_SVC,
  'top-selling': ORDER_SVC,
  'partner-statements': ORDER_SVC,
  'paid-invoices': ORDER_SVC,
  'pending-payments': ORDER_SVC,
  'overdue-payments': ORDER_SVC,
  'tax-collected': ORDER_SVC,
  'delivery-delays': ORDER_SVC,
  'qr-history': ORDER_SVC,
  'delivery-adjustments': ORDER_SVC,
  'revenue-summary': ORDER_SVC,

  'current-stock': INV_SVC,
  'low-stock': INV_SVC,
  'inventory-valuation': INV_SVC,
  'gst-summary': INV_SVC,
  'hsn-reports': INV_SVC,
  'damaged-stock': INV_SVC,
  'stock-movement': INV_SVC,

  'expense-summary': FIN_SVC,
  'supplier-purchases': FIN_SVC,
  'daily-purchases': FIN_SVC,
  'purchase-history': FIN_SVC,
  'profit-loss': FIN_SVC,
  'cash-flow': FIN_SVC,
  'balance-sheet': FIN_SVC,

  'credit-partners': AUTH_SVC,
  'loyalty-report': AUTH_SVC,
  'customer-history': AUTH_SVC,
  'driver-performance': AUTH_SVC,
  'credit-utilization': AUTH_SVC
};

router.get('/:type', authMiddleware, async (req, res) => {
  const { type } = req.params;
  const target = ROUTING[type];
  
  if (!target) return res.status(400).json({ message: 'Invalid report type' });

  try {
    const response = await axios.get(`${target}/api/reports/${type}`, { params: req.query });
    res.json(response.data);
  } catch (err) {
    console.error(`Report Error for ${type}:`, err.message);
    res.status(500).json({ message: 'Error generating report' });
  }
});

module.exports = router;
