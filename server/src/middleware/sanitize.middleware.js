/**
 * Recursively removes NoSQL operator keys (starting with '$') and dotted keys
 * from incoming JSON bodies and query objects to prevent MongoDB operator injection.
 */
export function stripUnsafeKeys(value, depth = 0) {
  if (depth > 8 || value === null || value === undefined) return value;

  if (Array.isArray(value)) {
    return value.map((item) => stripUnsafeKeys(item, depth + 1));
  }

  if (typeof value === 'object') {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = stripUnsafeKeys(val, depth + 1);
    }
    return clean;
  }

  return value;
}

export function sanitizeInputMiddleware(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = stripUnsafeKeys(req.body);
  }

  if (req.query && typeof req.query === 'object') {
    for (const key of Object.keys(req.query)) {
      if (key.startsWith('$') || key.includes('.')) {
        delete req.query[key];
      } else if (typeof req.query[key] === 'object') {
        req.query[key] = stripUnsafeKeys(req.query[key]);
      }
    }
  }

  next();
}
