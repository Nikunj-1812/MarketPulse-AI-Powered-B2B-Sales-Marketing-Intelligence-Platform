import { AppError } from '../shared/errors/AppError.js';

export function validate({ body, query, params } = {}) {
  return (req, _res, next) => {
    try {
      if (params) {
        const parsedParams = params.safeParse(req.params);
        if (!parsedParams.success) {
          return next(formatZodError(parsedParams.error, 'Invalid route parameters'));
        }
        Object.assign(req.params, parsedParams.data);
      }

      if (query) {
        const parsedQuery = query.safeParse(req.query);
        if (!parsedQuery.success) {
          return next(formatZodError(parsedQuery.error, 'Invalid query parameters'));
        }
        req.validatedQuery = parsedQuery.data;
      }

      if (body) {
        const parsedBody = body.safeParse(req.body ?? {});
        if (!parsedBody.success) {
          return next(formatZodError(parsedBody.error, 'Validation failed'));
        }
        req.body = parsedBody.data;
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };
}

function formatZodError(zodError, summaryMessage) {
  const details = zodError.issues.map((issue) => ({
    field: issue.path.join('.') || 'request',
    message: issue.message,
  }));

  const firstMessage = details[0]
    ? `${details[0].field !== 'request' ? `${details[0].field}: ` : ''}${details[0].message}`
    : summaryMessage;

  return new AppError(firstMessage, 400, 'VALIDATION_ERROR', details);
}
