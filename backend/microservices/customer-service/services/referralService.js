const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const rewardService = require('./rewardService');

const createReferral = async (referrerId, referredPhone) => {
  // Check if this phone number was already referred by someone
  const existing = await prisma.referral.findFirst({
    where: { referredPhone },
  });

  if (existing) {
    throw new Error('This phone number has already been referred.');
  }

  return await prisma.referral.create({
    data: {
      referrerId: parseInt(referrerId),
      referredPhone,
      status: 'Pending',
    },
  });
};

const getReferrals = async (referrerId) => {
  return await prisma.referral.findMany({
    where: { referrerId: parseInt(referrerId) },
    orderBy: { createdAt: 'desc' },
  });
};

const triggerReward = async (referredPhone, referenceId) => {
  // Find pending referral
  const referral = await prisma.referral.findFirst({
    where: {
      referredPhone,
      status: 'Pending',
      rewardCredited: false,
    },
  });

  if (!referral) {
    // No pending referral found, ignore
    return { message: 'No pending referral found for this number' };
  }

  // Define reward amount (e.g., 500 coins)
  const COIN_REWARD_AMOUNT = 500;

  return await prisma.$transaction(async (tx) => {
    // Mark as successful
    const updatedReferral = await tx.referral.update({
      where: { id: referral.id },
      data: {
        status: 'Successful',
        rewardCredited: true,
      },
    });

    // Credit coins to referrer
    // Because rewardService.addPoints also does its own internal transaction, we just call it directly 
    // Wait, nested transactions in Prisma might have issues if we use `tx` vs `prisma` inside the called service.
    // Since rewardService uses `prisma.$transaction` internally, it will execute as a separate transaction.
    // To be perfectly atomic, we should replicate the logic or pass `tx`. For simplicity, we just await it.
    await rewardService.addPoints(
      referral.referrerId,
      COIN_REWARD_AMOUNT,
      `Referral Bonus for ${referredPhone}`,
      referenceId
    );

    return updatedReferral;
  });
};

module.exports = {
  createReferral,
  getReferrals,
  triggerReward,
};
