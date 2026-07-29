const express = require('express');
const router = express.Router();
const walletController = require('../controllers/walletController');

router.get('/:partnerId', walletController.getWallet);
router.post('/credit', walletController.creditWallet);
router.post('/debit', walletController.debitWallet);
router.get('/transactions/:partnerId', walletController.getTransactions);

module.exports = router;
