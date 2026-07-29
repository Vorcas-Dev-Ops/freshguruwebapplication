const winston = require('winston');

// Custom formatter
const customFormat = winston.format.printf(({ level, message, timestamp, requestId, ...meta }) => {
  let logStr = `${timestamp} [${level.toUpperCase()}]`;
  if (requestId) {
    logStr += ` [${requestId}]`;
  }
  logStr += `: ${message}`;
  
  // Exclude stack from meta so it's not double printed if using winston.format.errors
  const { stack, ...safeMeta } = meta;
  if (Object.keys(safeMeta).length > 0) {
    logStr += ` | ${JSON.stringify(safeMeta)}`;
  }
  
  if (stack) {
    logStr += `\n${stack}`;
  }
  
  return logStr;
});

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'fgadmin-backend' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.colorize(),
        customFormat
      )
    }),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

// Helper functions for business events
logger.logBusinessEvent = (event, message, meta = {}) => {
  logger.info(`[BUSINESS_EVENT: ${event}] ${message}`, meta);
};

module.exports = logger;
