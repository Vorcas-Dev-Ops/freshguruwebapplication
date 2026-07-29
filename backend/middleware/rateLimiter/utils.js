const { logBlockedRequest } = require('./logger');

/**
 * Smart Key Generator
 * Prevents IP cycling attacks by prioritizing authenticated User IDs
 * or provided identifiers (like email/mobile in the request body)
 * over the standard IP address.
 */
const getLimitKey = (req) => {
    return req.user?.id || 
           req.body?.email || 
           req.body?.mobile || 
           req.body?.identifier || 
           req.ip;
};

/**
 * Standard Rate Limit Handler
 * Logs the blocked request and returns a standardized HTTP 429 response.
 */
const standardHandler = (req, res, next, options) => {
    logBlockedRequest(req, options.message);
    res.status(429).json({
        success: false,
        message: options.message || 'Too many requests, please try again later.',
        retryAfter: res.getHeader('Retry-After')
    });
};

module.exports = {
    getLimitKey,
    standardHandler
};
