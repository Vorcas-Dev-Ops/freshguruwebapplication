const express = require('express');
const router = express.Router();
const authMiddleware = require('../../middleware/auth');
const controller = require('./invoiceController');

router.post('/generate-pdf', authMiddleware, controller.generateInvoicePdf);
router.get('/template', authMiddleware, controller.getInvoiceTemplate);
router.put('/template', authMiddleware, controller.saveInvoiceTemplate);

module.exports = router;
