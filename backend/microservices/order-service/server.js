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
  res.status(200).json({ status: 'ok', service: 'order-service' });
});

// Import routes
const ordersRoutes = require('./routes/orders');
const deliveryRoutes = require('./routes/delivery');
const settlementsRoutes = require('./routes/settlements');
const cartRoutes = require('./routes/cart');
const driverOrdersRoutes = require('./routes/driverOrders');
const driverLocationsRoutes = require('./routes/driverLocations');

// Use routes
app.use('/api/orders', ordersRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/settlements', settlementsRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/driver', driverOrdersRoutes); // This will handle /orders, /history, /earnings
app.use('/api/driver/location', driverLocationsRoutes);
app.use('/api/reports', require('./routes/reports'));
app.use('/api/upload', require('./routes/upload'));

const db = require('./db');

const PORT = process.env.PORT || 5058;
app.listen(PORT, () => {
  console.log(`Order Service listening on port ${PORT}`);
});

