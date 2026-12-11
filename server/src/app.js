import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { corsOptions } from './config/cors.js';
import { checkDatabaseHealth } from './database/connect.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { requestLoggerMiddleware } from './shared/logger/logger.js';
import { sanitizeInputMiddleware } from './middleware/sanitize.middleware.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { csrfProtectionMiddleware } from './middleware/csrf.middleware.js';
import { notFoundMiddleware } from './middleware/notFound.js';
import { errorHandlerMiddleware } from './middleware/errorHandler.js';
import { createApiRouter } from './routes/index.js';

export function createApp() {
  const app = express();

  if (env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }
  app.disable('x-powered-by');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use('/uploads', express.static(path.resolve(env.serverRoot, env.UPLOAD_DIR)));
  app.use(cors(corsOptions));
  app.use(requestIdMiddleware);
  app.use(requestLoggerMiddleware);

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitizeInputMiddleware);
  app.use(csrfProtectionMiddleware);

  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'marketpulse-api',
      status: 'running',
      health: '/health',
      apiBase: '/api',
    });
  });

  app.get('/health', async (_req, res) => {
    const database = await checkDatabaseHealth();
    const healthy = database.state === 'connected';
    const memoryMB = Math.round(process.memoryUsage().rss / (1024 * 1024));
    res.status(healthy ? 200 : 503).json({
      success: healthy,
      status: healthy ? 'ok' : 'degraded',
      service: 'marketpulse-api',
      uptimeSeconds: Math.round(process.uptime()),
      memoryRssMB: memoryMB,
      database,
    });
  });

  const apiRouter = createApiRouter();

  // Mount on both /api (source brief baseline) and /api/v1 (versioned contract)
  app.use('/api/v1', apiRateLimiter, apiRouter);
  app.use('/api', apiRateLimiter, apiRouter);

  app.use(notFoundMiddleware);
  app.use(errorHandlerMiddleware);

  return app;
}
