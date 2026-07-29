const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');
const config = require('./config');
const { getStore } = require('./store');
const { getLimitKey, standardHandler } = require('./utils');

// --- Login Limiter ---

const loginSpeedLimiter = slowDown({
    windowMs: config.limits.auth.loginSpeedWindow,
    delayAfter: config.limits.auth.loginDelayAfter,
    delayMs: (hits) => (hits - config.limits.auth.loginDelayAfter) * 1000,
    keyGenerator: getLimitKey,
    // getStore returns undefined when Redis is disabled, falling back to MemoryStore
    store: getStore('sd:login')
});

const loginBlockLimiter = rateLimit({
    windowMs: config.limits.auth.loginBlockWindow,
    max: config.limits.auth.loginMax,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many login attempts. Please try again later.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:login')
});

const loginLimiter = [loginSpeedLimiter, loginBlockLimiter];

// --- OTP Limiter ---

const otpLimiter = rateLimit({
    windowMs: config.limits.auth.otpWindow,
    max: config.limits.auth.otpMax,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many OTP requests. Please try again later.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:otp')
});

// --- Generic Auth Operations (Forgot Password, Registration) ---

const genericAuthLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many authentication operations. Please try again later.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:auth:generic')
});

module.exports = {
    loginLimiter,
    otpLimiter,
    genericAuthLimiter
};
