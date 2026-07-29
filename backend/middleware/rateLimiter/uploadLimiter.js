const rateLimit = require('express-rate-limit');
const config = require('./config');
const { getStore } = require('./store');
const { getLimitKey, standardHandler } = require('./utils');

const fileUploadLimiter = rateLimit({
    windowMs: config.limits.upload.window,
    max: config.limits.upload.max,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many file uploads. Please try again later.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:upload')
});

module.exports = {
    fileUploadLimiter
};
