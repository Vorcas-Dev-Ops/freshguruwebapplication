/**
 * Logging Abstraction for Rate Limiting
 * 
 * Development: Uses console.log/warn
 * Production: Can be swapped out for Winston or Pino
 * 
 * To switch to Winston/Pino in production, simply replace the 
 * console.warn / console.info calls below with your logger instance.
 * Example: logger.warn(logData)
 */

const logBlockedRequest = (req, reason) => {
    const logData = {
        timestamp: new Date().toISOString(),
        event: 'RATE_LIMIT_BLOCKED',
        ip: req.ip,
        userId: req.user?.id || 'unauthenticated',
        route: req.originalUrl,
        method: req.method,
        userAgent: req.get('User-Agent') || 'unknown',
        deviceId: req.get('X-Device-ID') || 'unknown',
        reason: reason
    };

    // Use JSON.stringify for structured logging which works well with Datadog/ELK
    console.warn(JSON.stringify(logData));
};

const logInfo = (message, data = {}) => {
    console.info(JSON.stringify({
        timestamp: new Date().toISOString(),
        event: 'RATE_LIMIT_INFO',
        message,
        ...data
    }));
};

const logError = (message, error) => {
    console.error(JSON.stringify({
        timestamp: new Date().toISOString(),
        event: 'RATE_LIMIT_ERROR',
        message,
        error: error.message || error
    }));
};

module.exports = {
    logBlockedRequest,
    logInfo,
    logError
};
