const express = require('express');
const router = express.Router();
const referralController = require('../controllers/referralController');

router.post('/create', referralController.createReferral);
router.get('/:partnerId', referralController.getReferrals);
router.post('/trigger-reward', referralController.triggerReward);

module.exports = router;
