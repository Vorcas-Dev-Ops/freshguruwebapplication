const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { PrismaClient } = require('@prisma/client');

dotenv.config();

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

// Basic health check
app.get('/health', (req, res) => {
  res.json({ status: 'Customer Service is running', db: 'Connected' });
});

// Import routes
const walletRoutes = require('./routes/wallet');
const rewardsRoutes = require('./routes/rewards');
const referralsRoutes = require('./routes/referrals');

// Use routes
app.use('/api/wallet', walletRoutes);
app.use('/api/rewards', rewardsRoutes);
app.use('/api/referrals', referralsRoutes);
const PORT = process.env.PORT || 5062;

app.listen(PORT, () => {
  console.log(`Customer Service running on port ${PORT}`);
});
