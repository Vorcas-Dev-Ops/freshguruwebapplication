const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getWallet = async (partnerId) => {
  let wallet = await prisma.wallet.findUnique({
    where: { partnerId: parseInt(partnerId) },
  });

  if (!wallet) {
    wallet = await prisma.wallet.create({
      data: { partnerId: parseInt(partnerId), balance: 0.00 },
    });
  }
  return wallet;
};

// Credit adds money TO the wallet (increases balance or pays off debt)
const creditWallet = async (partnerId, amount, description, referenceId) => {
  if (parseFloat(amount) <= 0) throw new Error('Amount must be positive');

  return await prisma.$transaction(async (tx) => {
    let wallet = await tx.wallet.findUnique({ where: { partnerId: parseInt(partnerId) } });
    if (!wallet) {
      wallet = await tx.wallet.create({ data: { partnerId: parseInt(partnerId), balance: 0 } });
    }

    // Increase balance
    const newBalance = parseFloat(wallet.balance) + parseFloat(amount);

    wallet = await tx.wallet.update({
      where: { id: wallet.id },
      data: { balance: newBalance },
    });

    const transaction = await tx.walletTransaction.create({
      data: {
        partnerId: parseInt(partnerId),
        amount: parseFloat(amount),
        type: 'CREDIT',
        description: description || 'Wallet credited',
        referenceId: referenceId || null,
      },
    });

    return { wallet, transaction };
  });
};

// Debit removes money FROM the wallet (decreases balance or adds to debt if negative allowed)
const debitWallet = async (partnerId, amount, description, referenceId, allowNegative = true) => {
  if (parseFloat(amount) <= 0) throw new Error('Amount must be positive');

  return await prisma.$transaction(async (tx) => {
    let wallet = await tx.wallet.findUnique({ where: { partnerId: parseInt(partnerId) } });
    if (!wallet) {
      wallet = await tx.wallet.create({ data: { partnerId: parseInt(partnerId), balance: 0 } });
    }

    const newBalance = parseFloat(wallet.balance) - parseFloat(amount);

    if (!allowNegative && newBalance < 0) {
      throw new Error('Insufficient wallet balance');
    }

    wallet = await tx.wallet.update({
      where: { id: wallet.id },
      data: { balance: newBalance },
    });

    const transaction = await tx.walletTransaction.create({
      data: {
        partnerId: parseInt(partnerId),
        amount: parseFloat(amount),
        type: 'DEBIT',
        description: description || 'Wallet debited',
        referenceId: referenceId || null,
      },
    });

    return { wallet, transaction };
  });
};

const getWalletTransactions = async (partnerId) => {
  return await prisma.walletTransaction.findMany({
    where: { partnerId: parseInt(partnerId) },
    orderBy: { createdAt: 'desc' },
  });
};

module.exports = {
  getWallet,
  creditWallet,
  debitWallet,
  getWalletTransactions,
};
