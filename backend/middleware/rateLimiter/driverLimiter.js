const rateLimit = require('express-rate-limit');
const config = require('./config');
const { getStore } = require('./store');
const { getLimitKey, standardHandler } = require('./utils');

const locationLimiter = rateLimit({
    windowMs: config.limits.driver.locationWindow,
    max: config.limits.driver.locationMax,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many location updates. Please wait a moment.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:driver:location')
});

const deliveryStateLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 15,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many state updates. Please wait a moment.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:driver:state')
});

module.exports = {
    locationLimiter,
    deliveryStateLimiter
};
