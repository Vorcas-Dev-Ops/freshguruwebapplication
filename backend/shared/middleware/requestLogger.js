const crypto = require('crypto');
const logger = require('../logger/logger');

const requestLogger = (req, res, next) => {
  // Generate a short request ID or use one from headers
  req.id = req.headers['x-request-id'] || crypto.randomBytes(4).toString('hex');
  
  // Attach a child logger to the request
  req.logger = logger.child({ requestId: req.id });
  
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const msg = `${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`;
    
    // Log based on status code
    if (res.statusCode >= 500) {
      req.logger.error(msg);
    } else if (res.statusCode >= 400) {
      req.logger.warn(msg);
    } else {
      req.logger.info(msg);
    }
  });

  next();
};

module.exports = requestLogger;
