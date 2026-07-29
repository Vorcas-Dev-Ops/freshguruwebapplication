const referralService = require('../services/referralService');

const createReferral = async (req, res) => {
  const { referrerId, referredPhone } = req.body;
  try {
    const result = await referralService.createReferral(referrerId, referredPhone);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const getReferrals = async (req, res) => {
  const { partnerId } = req.params;
  try {
    const result = await referralService.getReferrals(partnerId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const triggerReward = async (req, res) => {
  const { referredPhone, referenceId } = req.body;
  try {
    const result = await referralService.triggerReward(referredPhone, referenceId);
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

module.exports = {
  createReferral,
  getReferrals,
  triggerReward,
};
