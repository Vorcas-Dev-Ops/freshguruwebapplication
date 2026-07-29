const express = require('express');
const router = express.Router();
const rewardController = require('../controllers/rewardController');

router.get('/:partnerId', rewardController.getReward);
router.post('/add', rewardController.addPoints);
router.post('/redeem', rewardController.redeemPoints);
router.get('/transactions/:partnerId', rewardController.getTransactions);

module.exports = router;
