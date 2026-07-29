const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();
const db = require('./db');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket) => {
  console.log('Client connected to WebSocket:', socket.id);
  
  socket.on('join_room', (room) => {
    socket.join(room);
    console.log(`Socket ${socket.id} joined room ${room}`);
  });

  socket.on('leave_room', (room) => {
    socket.leave(room);
    console.log(`Socket ${socket.id} left room ${room}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

app.use(cors());

// Serve static uploads globally from API gateway
const uploadsPath = path.join(__dirname, '../../uploads');
app.use('/uploads', express.static(uploadsPath));

// Internal webhook for microservices to broadcast websocket events
app.post('/api/internal/emit', express.json(), (req, res) => {
  const apiKey = req.headers['x-internal-api-key'];
  const expectedKey = process.env.INTERNAL_API_KEY || 'super-secret-key-123';
  
  if (apiKey !== expectedKey) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const { event, data, room } = req.body;
  if (!event) {
    return res.status(400).json({ message: 'Event required' });
  }

  if (room) {
    io.to(room).emit(event, data);
  } else {
    io.emit(event, data);
  }
  res.status(200).json({ success: true, event });
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'api-gateway' });
});

// Proxy rules
const services = {
  auth: process.env.AUTH_SERVICE_URL || 'http://localhost:5056',
  inventory: process.env.INVENTORY_SERVICE_URL || 'http://localhost:5057',
  order: process.env.ORDER_SERVICE_URL || 'http://localhost:5058',
  finance: process.env.FINANCE_SERVICE_URL || 'http://localhost:5059',
  analytics: process.env.ANALYTICS_SERVICE_URL || 'http://localhost:5060',
  notification: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:5061',
  customer: process.env.CUSTOMER_SERVICE_URL || 'http://localhost:5062',
  support: process.env.SUPPORT_SERVICE_URL || 'http://localhost:5063'
};

// --- Partner App Routes ---
app.use('/api/partner/v1/products', createProxyMiddleware({
  target: services.inventory,
  changeOrigin: true,
  pathRewrite: { '^/api/partner/v1/products': '/api/public/products' }
}));

app.use('/api/partner/v1/categories', createProxyMiddleware({
  target: services.inventory,
  changeOrigin: true,
  pathRewrite: { '^/api/partner/v1/categories': '/api/public/categories' }
}));

app.use('/api/partner/v1/profile', createProxyMiddleware({
  target: services.customer,
  changeOrigin: true,
  pathRewrite: { '^/api/partner/v1/profile': '/' }
}));

// --- Auth Service ---
app.use(createProxyMiddleware({
  target: services.auth,
  changeOrigin: true,
  pathFilter: ['/api/auth/**', '/api/partner-auth/**', '/api/security/**', '/api/settings/**', '/api/logs/**', '/api/partners/**', '/api/drivers/**', '/api/driver/auth/**', '/api/driver/profile/**', '/api/driver/status/**']
}));

// --- Inventory Service ---
app.use(createProxyMiddleware({
  target: services.inventory,
  changeOrigin: true,
  pathFilter: ['/api/inventory/**', '/api/categories/**', '/api/farm-inventory/**', '/api/public/**', '/api/uploads/**', '/api/banners/**']
}));

// --- Order Service ---
app.use(createProxyMiddleware({
  target: services.order,
  changeOrigin: true,
  pathFilter: ['/api/orders/**', '/api/delivery/**', '/api/settlements/**', '/api/driver/orders/**', '/api/driver/location/**', '/api/driver/earnings/**', '/api/driver/history/**', '/api/upload/**']
}));

// --- Finance Service ---
app.use(createProxyMiddleware({
  target: services.finance,
  changeOrigin: true,
  pathFilter: ['/api/invoice/**', '/api/payments/**', '/api/expenses/**', '/api/backup/**']
}));

// --- Analytics Service ---
app.use(createProxyMiddleware({
  target: services.analytics,
  changeOrigin: true,
  pathFilter: ['/api/analytics/**', '/api/customer-insights/**', '/api/dashboard/**', '/api/insights/**', '/api/reports/**']
}));

// --- Notification Service ---
app.use(createProxyMiddleware({
  target: services.notification,
  changeOrigin: true,
  pathFilter: ['/api/notifications/**', '/api/promotions/**']
}));

// --- Support Service ---
app.use(createProxyMiddleware({
  target: services.support,
  changeOrigin: true,
  pathFilter: ['/api/support/**']
}));

const PORT = process.env.PORT || 5055;

// Initialize database once from gateway
db.initDb().then(() => {
  server.listen(PORT, () => {
    console.log(`API Gateway listening on port ${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
});
