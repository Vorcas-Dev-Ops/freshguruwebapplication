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
  res.status(200).json({ status: 'ok', service: 'auth-service' });
});

// Import routes
const authRoutes = require('./routes/auth');
const partnerAuthRoutes = require('./routes/partnerAuth');
const securityRoutes = require('./routes/security');
const settingsRoutes = require('./routes/settings');
const logsRoutes = require('./routes/logs');
const partnersRoutes = require('./routes/partners');
const driversRoutes = require('./routes/drivers');
const driverAppRoutes = require('./routes/driverApp');
// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/partner-auth', partnerAuthRoutes);
app.use('/api/security', securityRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/logs', logsRoutes);
app.use('/api/partners', partnersRoutes);
app.use('/api/drivers', driversRoutes);
app.use('/api/driver', driverAppRoutes);
app.use('/api/reports', require('./routes/reports'));

const db = require('./db');

const PORT = process.env.PORT || 5056;

db.initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`Auth Service listening on port ${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
});

