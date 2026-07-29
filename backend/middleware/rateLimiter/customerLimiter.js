const rateLimit = require('express-rate-limit');
const config = require('./config');
const { getStore } = require('./store');
const { getLimitKey, standardHandler } = require('./utils');

const searchLimiter = rateLimit({
    windowMs: config.limits.customer.searchWindow,
    max: config.limits.customer.searchMax,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many search requests. Please wait a moment.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:customer:search')
});

const cartLimiter = rateLimit({
    windowMs: config.limits.customer.cartWindow,
    max: config.limits.customer.cartMax,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many cart operations. Please wait a moment.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:customer:cart')
});

const orderLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 10,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many order placements. Please wait a moment.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:customer:order')
});

const reviewLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 5,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many reviews submitted. Please wait a moment.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:customer:review')
});

module.exports = {
    searchLimiter,
    cartLimiter,
    orderLimiter,
    reviewLimiter
};
