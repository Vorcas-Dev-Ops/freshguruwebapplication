# Rate Limiter Middleware Module

This module provides enterprise-grade, distributed rate-limiting for the backend microservices.

## Features
- **Smart Key Generation**: Rates limits based on `User ID`, `Email`, or `IP Address`.
- **Role-Based Limits**: Different limits for Customer, Driver, Admin, and Super Admin.
- **Slow Down Mechanisms**: Uses `express-slow-down` to throttle brute-force login attempts before a complete block.
- **Idempotency**: Protects payment APIs from duplicate transactions.
- **Distributed Ready**: Defaults to in-memory for development but instantly scales to Redis for production.

## Environment Variables

Configure these in your microservice's `.env` file:

```env
# Redis Configuration (Required for Production)
USE_REDIS=true
REDIS_URL=redis://localhost:6379

# API Gateway Mode (Uncomment if using Kong/Nginx)
# TRUST_PROXY=true

# Logging
LOG_LEVEL=info

# Custom Limits (Optional - Default values exist)
RL_GLOBAL_MAX=200
RL_LOGIN_MAX=5
```

## How to Create a New Limiter

1. Add your new limit configuration to `config.js`.
2. Create or open the relevant limiter file (e.g., `customerLimiter.js`).
3. Use the `getStore()` abstraction to automatically handle Redis/Memory switching:

```javascript
const rateLimit = require('express-rate-limit');
const config = require('./config');
const { getStore } = require('./store');
const { getLimitKey, standardHandler } = require('./utils');

const myNewLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 50,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many requests.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:my_new_feature') // Important: Prefix with rl:
});

module.exports = { myNewLimiter };
```
4. Export it from `index.js`.

## Route Usage & Middleware Order

**CRITICAL:** The order of middleware is extremely important, especially for authenticated routes. The rate limiter needs access to `req.user.id` to prevent IP cycling attacks.

### Correct Order for Authenticated Routes:
1. `authMiddleware` (Sets `req.user`)
2. `rateLimiter` (Reads `req.user`)
3. `multer` or other body parsers
4. `controller`

```javascript
router.post(
    "/update-location",
    authMiddleware, // <- MUST BE FIRST
    locationLimiter, // <- THEN LIMITER
    driverController.updateLocation
);
```

### Order for Unauthenticated Routes:
```javascript
router.post(
    "/login",
    loginLimiter,
    authController.login
);
```

### Idempotency Example (Payments)
Only save successful responses to prevent caching temporary errors.

```javascript
router.post('/create-payment', authMiddleware, paymentLimiter, async (req, res) => {
    const paymentResult = await processPayment(req.body);
    
    // Only save to cache if successful!
    if (paymentResult.success) {
        res.saveIdempotencyResponse(paymentResult);
    }
    
    res.status(200).json(paymentResult);
});
```

## Production Notes
- **Redis**: You *must* configure Redis if you deploy multiple instances of your Node.js backend. In-memory limiters do not share state across containers.
- **Trust Proxy**: If you are deploying behind a Load Balancer (AWS ELB) or Nginx, you must ensure `app.set('trust proxy', 1)` is called in your main `app.js`, otherwise all requests will appear to come from the Load Balancer's IP address.
