const rateLimit = require('express-rate-limit');
const config = require('./config');
const { getStore } = require('./store');
const { getLimitKey, standardHandler } = require('./utils');
const { idempotencyCheck } = require('./idempotency');

const paymentRateLimiter = rateLimit({
    windowMs: config.limits.payment.window,
    max: config.limits.payment.max,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many payment requests. Please wait a moment.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:payment')
});

// For endpoints that create or mutate payments, apply both rate limiting and idempotency
const paymentLimiter = [paymentRateLimiter, idempotencyCheck];

module.exports = {
    paymentRateLimiter,
    paymentLimiter
};
