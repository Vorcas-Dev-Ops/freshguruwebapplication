const { AppError } = require('../errors');
const logger = require('../logger/logger');

const errorHandler = (err, req, res, next) => {
  const reqLogger = req.logger || logger;
  const requestId = req.id;

  let error = { ...err };
  error.message = err.message;
  error.name = err.name;
  error.stack = err.stack;

  // 1. Log the raw error internally
  if (!err.isOperational || err.statusCode >= 500) {
    reqLogger.error(`Unhandled/System Exception: ${err.message}`, { stack: err.stack });
  } else {
    reqLogger.warn(`Operational Error: ${err.message}`);
  }

  // 2. Map Database/Mongoose/Sequelize errors to custom errors
  if (err.code === 11000 || err.name === 'SequelizeUniqueConstraintError') {
    const message = 'Duplicate field value entered';
    error = new AppError(message, 409, 'DUPLICATE_ENTRY');
  }
  
  if (err.name === 'ValidationError') {
    // Handling Mongoose/Sequelize validation error shape
    let errors = [];
    if (err.errors) {
      // Assuming array or object
      if (Array.isArray(err.errors)) {
         errors = err.errors.map(val => ({ field: val.path, message: val.message }));
      } else {
         errors = Object.values(err.errors).map(val => ({ field: val.path, message: val.message }));
      }
    }
    error = new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors);
  }

  // 3. Prepare Standardized API Response
  const statusCode = error.statusCode || err.statusCode || 500;
  const errorCode = error.errorCode || 'INTERNAL_SERVER_ERROR';
  const message = (error.isOperational || statusCode < 500) ? error.message : 'Something went wrong on our end';
  const validationErrors = error.errors || [];

  const response = {
    success: false,
    message,
    errorCode,
    requestId,
    statusCode,
  };

  // Add validation errors array if present
  if (validationErrors.length > 0) {
    response.errors = validationErrors;
  }

  // Add stack trace only in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = error.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
