const rateLimit = require('express-rate-limit');
const config = require('./config');
const { getStore } = require('./store');
const { standardHandler } = require('./utils');
const { logInfo } = require('./logger');

const whitelistPaths = ['/health', '/internal', '/cron', '/webhook'];

const globalLimiter = rateLimit({
    windowMs: config.limits.global.windowMs,
    max: config.limits.global.max,
    skip: (req) => {
        // Skip rate limiting for whitelisted internal paths
        const isWhitelisted = whitelistPaths.some(path => req.path.startsWith(path));
        if (isWhitelisted) {
            logInfo(`Skipped rate limiting for whitelisted path: ${req.path}`);
        }
        return isWhitelisted;
    },
    handler: (req, res, next, options) => {
        options.message = 'Global rate limit exceeded. Please wait a moment.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:global')
});

module.exports = { globalLimiter };
