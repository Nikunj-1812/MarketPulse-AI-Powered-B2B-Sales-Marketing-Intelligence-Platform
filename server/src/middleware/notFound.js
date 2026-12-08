import { AppError } from '../shared/errors/AppError.js';

export function notFoundMiddleware(req, _res, next) {
  next(
    new AppError(
      `Endpoint not found: ${req.method} ${req.originalUrl}`,
      404,
      'NOT_FOUND'
    )
  );
}
