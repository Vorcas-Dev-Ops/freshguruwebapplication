const AppError = require('./AppError');

class ValidationError extends AppError {
  constructor(message = 'Validation failed', errors = []) {
    super(message, 400, 'VALIDATION_ERROR', errors);
  }
}

class AuthenticationError extends AppError {
  constructor(message = 'Authentication failed') {
    super(message, 401, 'AUTHENTICATION_ERROR');
  }
}

class AuthorizationError extends AppError {
  constructor(message = 'Access denied') {
    super(message, 403, 'AUTHORIZATION_ERROR');
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

class ConflictError extends AppError {
  constructor(message = 'Resource conflict') {
    super(message, 409, 'CONFLICT_ERROR');
  }
}

class RateLimitError extends AppError {
  constructor(message = 'Too many requests') {
    super(message, 429, 'RATE_LIMIT_EXCEEDED');
  }
}

class DatabaseError extends AppError {
  constructor(message = 'Database operation failed') {
    super(message, 500, 'DATABASE_ERROR');
  }
}

class InternalServerError extends AppError {
  constructor(message = 'Internal server error') {
    super(message, 500, 'INTERNAL_SERVER_ERROR');
  }
}

class PaymentError extends AppError {
  constructor(message = 'Payment error', errorCode = 'PAYMENT_ERROR') {
    super(message, 402, errorCode);
  }
}

class PaymentFailedError extends PaymentError {
  constructor(message = 'Payment failed') {
    super(message, 'PAYMENT_FAILED');
  }
}

class PaymentTimeoutError extends PaymentError {
  constructor(message = 'Payment timed out') {
    super(message, 'PAYMENT_TIMEOUT');
  }
}

class DuplicatePaymentError extends PaymentError {
  constructor(message = 'Duplicate payment detected') {
    super(message, 'DUPLICATE_PAYMENT');
  }
}

class RefundFailedError extends PaymentError {
  constructor(message = 'Refund failed') {
    super(message, 'REFUND_FAILED');
  }
}

module.exports = {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  DatabaseError,
  InternalServerError,
  PaymentError,
  PaymentFailedError,
  PaymentTimeoutError,
  DuplicatePaymentError,
  RefundFailedError
};
