const AppError = require('../utils/AppError');

function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal server error';

  if (statusCode >= 500 && process.env.NODE_ENV !== 'production') {
    const safeDetails = String(err.stack || `${err.name || 'Error'}: ${err.message || ''}`)
      .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, '[redacted MongoDB URI]')
      .replace(/\b(bearer\s+)[^\s,;]+/gi, '$1[redacted]')
      .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[redacted JWT]')
      .replace(/\b(password|secret|token)\s*[:=]\s*[^\s,;]+/gi, '$1=[redacted]');
    const properties = [
      err.name,
      err.path ? `path=${err.path}` : null,
      err.kind ? `kind=${err.kind}` : null,
      err.valueType ? `valueType=${err.valueType}` : null,
    ].filter(Boolean).join(' ');
    console.error(`[api:error] ${req.method} ${req.path} ${properties}\n${safeDetails}`);
  }

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = err.keyValue ? Object.keys(err.keyValue).join(', ') : 'field';
    message = `Duplicate value for ${duplicateField}`;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join('; ');
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired';
  }

  if (statusCode >= 500) {
    message = 'Internal server error';
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = { notFound, errorHandler };
