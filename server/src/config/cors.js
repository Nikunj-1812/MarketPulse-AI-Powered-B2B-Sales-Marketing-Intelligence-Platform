import { env } from './env.js';
import { AppError } from '../shared/errors/AppError.js';

export const corsOptions = {
  origin(origin, callback) {
    if (!origin) {
      return callback(null, true);
    }

    if (env.allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(
      new AppError(
        `Origin ${origin} is not permitted by CORS policy`,
        403,
        'CORS_ORIGIN_DENIED'
      )
    );
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Request-Id',
    'X-Requested-With',
  ],
};
