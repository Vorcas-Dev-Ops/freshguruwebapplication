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
  res.status(200).json({ status: 'ok', service: 'notification-service' });
});

// Import routes
const notificationsRoutes = require('./routes/notifications');
const promotionRoutes = require('./routes/promotions');

// Use routes
app.use('/api/notifications', notificationsRoutes);
app.use('/api/promotions', promotionRoutes);

const db = require('./db');

const PORT = process.env.PORT || 5061;
app.listen(PORT, () => {
  console.log(`Notification Service listening on port ${PORT}`);
});

