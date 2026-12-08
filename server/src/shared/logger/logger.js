import { env } from '../../config/env.js';

const SENSITIVE_KEYS = new Set([
  'password',
  'currentpassword',
  'newpassword',
  'passwordhash',
  'token',
  'accesstoken',
  'refreshtoken',
  'authorization',
  'cookie',
  'set-cookie',
  'jwt_secret',
  'mongodb_uri',
  'secret',
]);

export function redactSensitiveData(value, depth = 0) {
  if (depth > 6 || value === null || value === undefined) return value;

  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveData(item, depth + 1));
  }

  if (typeof value === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        out[key] = '[REDACTED]';
      } else {
        out[key] = redactSensitiveData(val, depth + 1);
      }
    }
    return out;
  }

  return value;
}

function writeLog(level, event, meta = {}) {
  if (env.NODE_ENV === 'test' && process.env.ENABLE_TEST_LOGS !== 'true') {
    return null;
  }

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'marketpulse-api',
    event,
    ...redactSensitiveData(meta),
  };

  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
  return entry;
}

export const logger = {
  info: (event, meta) => writeLog('info', event, meta),
  warn: (event, meta) => writeLog('warn', event, meta),
  error: (event, meta) => writeLog('error', event, meta),
};

export function requestLoggerMiddleware(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    logger.info('http_request', {
      requestId: req.requestId || null,
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
      userId: req.user?._id ? String(req.user._id) : null,
    });
  });
  next();
}
