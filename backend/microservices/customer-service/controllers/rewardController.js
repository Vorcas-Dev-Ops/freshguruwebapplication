const rewardService = require('../services/rewardService');

const getReward = async (req, res) => {
  const { partnerId } = req.params;
  try {
    const reward = await rewardService.getReward(partnerId);
    res.json(reward);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const addPoints = async (req, res) => {
  const { partnerId, points, description, referenceId } = req.body;
  try {
    const result = await rewardService.addPoints(partnerId, points, description, referenceId);
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const redeemPoints = async (req, res) => {
  const { partnerId, points, description, referenceId } = req.body;
  try {
    const result = await rewardService.redeemPoints(partnerId, points, description, referenceId);
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const getTransactions = async (req, res) => {
  const { partnerId } = req.params;
  try {
    const tx = await rewardService.getRewardTransactions(partnerId);
    res.json(tx);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getReward,
  addPoints,
  redeemPoints,
  getTransactions,
};
