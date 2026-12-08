import { env } from '../config/env.js';
import { logger } from '../shared/logger/logger.js';

export function errorHandlerMiddleware(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'An unexpected internal error occurred.';
  let details = err.details || null;

  // Mongoose CastError (invalid ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_OBJECT_ID';
    message = `Invalid identifier provided for field '${err.path}'.`;
  }

  // Mongoose ValidationError
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = details[0]?.message || 'Validation failed.';
  }

  // MongoDB Duplicate Key (E11000)
  if (err.code === 11000) {
    statusCode = 409;
    code = 'CONFLICT';
    const dupFields = Object.keys(err.keyPattern || err.keyValue || {});
    message = dupFields.length
      ? `A record with this ${dupFields.join(', ')} already exists.`
      : 'Duplicate record conflict.';
  }

  // Multer file upload errors
  if (err.name === 'MulterError') {
    statusCode = 400;
    code = 'UPLOAD_ERROR';
    message = err.message;
  }

  const isProd = env.NODE_ENV === 'production';
  if (isProd && statusCode >= 500) {
    message = 'An unexpected internal server error occurred.';
    details = null;
  }

  if (statusCode >= 500) {
    logger.error('server_error', {
      requestId: req.requestId || null,
      method: req.method,
      path: req.originalUrl,
      code,
      statusCode,
      message: err.message,
      userId: req.user?._id ? String(req.user._id) : null,
    });
  } else if (statusCode >= 400) {
    logger.warn('client_error', {
      requestId: req.requestId || null,
      method: req.method,
      path: req.originalUrl,
      code,
      statusCode,
      message,
    });
  }

  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
    meta: {
      requestId: req.requestId || null,
    },
  });
}
