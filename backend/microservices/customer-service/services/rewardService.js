const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getReward = async (partnerId) => {
  let reward = await prisma.reward.findUnique({
    where: { partnerId: parseInt(partnerId) },
  });

  if (!reward) {
    reward = await prisma.reward.create({
      data: { partnerId: parseInt(partnerId), points: 0 },
    });
  }
  return reward;
};

const addPoints = async (partnerId, points, description, referenceId) => {
  if (parseInt(points) <= 0) throw new Error('Points must be positive');

  return await prisma.$transaction(async (tx) => {
    let reward = await tx.reward.findUnique({ where: { partnerId: parseInt(partnerId) } });
    if (!reward) {
      reward = await tx.reward.create({ data: { partnerId: parseInt(partnerId), points: 0 } });
    }

    const newPoints = reward.points + parseInt(points);

    reward = await tx.reward.update({
      where: { id: reward.id },
      data: { points: newPoints },
    });

    const transaction = await tx.rewardTransaction.create({
      data: {
        partnerId: parseInt(partnerId),
        points: parseInt(points),
        type: 'EARN',
        description: description || 'Coins earned',
        referenceId: referenceId || null,
      },
    });

    return { reward, transaction };
  });
};

const redeemPoints = async (partnerId, points, description, referenceId) => {
  if (parseInt(points) <= 0) throw new Error('Points must be positive');

  return await prisma.$transaction(async (tx) => {
    let reward = await tx.reward.findUnique({ where: { partnerId: parseInt(partnerId) } });
    if (!reward) {
      reward = await tx.reward.create({ data: { partnerId: parseInt(partnerId), points: 0 } });
    }

    if (reward.points < parseInt(points)) {
      throw new Error('Insufficient coins balance');
    }

    const newPoints = reward.points - parseInt(points);

    reward = await tx.reward.update({
      where: { id: reward.id },
      data: { points: newPoints },
    });

    const transaction = await tx.rewardTransaction.create({
      data: {
        partnerId: parseInt(partnerId),
        points: parseInt(points),
        type: 'REDEEM',
        description: description || 'Coins redeemed',
        referenceId: referenceId || null,
      },
    });

    return { reward, transaction };
  });
};

const getRewardTransactions = async (partnerId) => {
  return await prisma.rewardTransaction.findMany({
    where: { partnerId: parseInt(partnerId) },
    orderBy: { createdAt: 'desc' },
  });
};

module.exports = {
  getReward,
  addPoints,
  redeemPoints,
  getRewardTransactions,
};
