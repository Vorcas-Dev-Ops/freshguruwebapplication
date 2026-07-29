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
  res.status(200).json({ status: 'ok', service: 'inventory-service' });
});

// Import routes
const inventoryRoutes = require('./routes/inventory');
const categoriesRoutes = require('./routes/categories');
const farmInventoryRoutes = require('./routes/farmInventory');
const inventoryAnalyticsRoutes = require('./routes/inventoryAnalytics');
const publicRoutes = require('./routes/public');
const internalRoutes = require('./routes/internal');
const uploadsRoutes = require('./routes/uploads');
const bannersRoutes = require('./routes/banners');

// Use routes
app.use('/internal', internalRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/farm-inventory', farmInventoryRoutes);
app.use('/api/inventory/analytics', inventoryAnalyticsRoutes);
app.use('/api/reports', require('./routes/reports'));
app.use('/api/public', publicRoutes);
app.use('/api/uploads', uploadsRoutes);
app.use('/api/banners', bannersRoutes);

const db = require('./db');

const PORT = process.env.PORT || 5057;
app.listen(PORT, () => {
  console.log(`Inventory Service listening on port ${PORT}`);
});

