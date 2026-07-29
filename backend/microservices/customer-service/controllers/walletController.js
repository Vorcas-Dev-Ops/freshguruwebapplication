const walletService = require('../services/walletService');

const getWallet = async (req, res) => {
  const { partnerId } = req.params;
  try {
    const wallet = await walletService.getWallet(partnerId);
    res.json(wallet);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const creditWallet = async (req, res) => {
  const { partnerId, amount, description, referenceId } = req.body;
  try {
    const result = await walletService.creditWallet(partnerId, amount, description, referenceId);
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const debitWallet = async (req, res) => {
  const { partnerId, amount, description, referenceId, allowNegative } = req.body;
  try {
    const result = await walletService.debitWallet(partnerId, amount, description, referenceId, allowNegative);
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const getTransactions = async (req, res) => {
  const { partnerId } = req.params;
  try {
    const tx = await walletService.getWalletTransactions(partnerId);
    res.json(tx);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getWallet,
  creditWallet,
  debitWallet,
  getTransactions,
};
