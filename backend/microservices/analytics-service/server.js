const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use((req, res, next) => {
  req.io = {
    emit: async (event, data) => {
      try {
        const gatewayUrl = process.env.GATEWAY_URL || 'http://localhost:5055';
        const apiKey = process.env.INTERNAL_API_KEY || 'super-secret-key-123';
        
        await fetch(`${gatewayUrl}/api/internal/emit`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-internal-api-key': apiKey
          },
          body: JSON.stringify({ event, data })
        });
      } catch (err) {
        console.error(`Failed to emit event ${event} via webhook:`, err.message);
      }
    }
  };
  next();
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'analytics-service' });
});

// Import routes
const analyticsRoutes = require('./routes/analytics');
const customerInsightsRoutes = require('./routes/customerInsights');
const dashboardRoutes = require('./routes/dashboard');
const insightsRoutes = require('./routes/insights');
const reportsRoutes = require('./routes/reports');

// Use routes
app.use('/api/analytics', analyticsRoutes);
app.use('/api/customer-insights', customerInsightsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/insights', insightsRoutes);
app.use('/api/reports', reportsRoutes);

const db = require('./db');

const PORT = process.env.PORT || 5060;
app.listen(PORT, () => {
  console.log(`Analytics Service listening on port ${PORT}`);
});
