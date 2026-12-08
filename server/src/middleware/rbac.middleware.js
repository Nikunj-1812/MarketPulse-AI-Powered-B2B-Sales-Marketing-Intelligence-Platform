import { AppError } from '../shared/errors/AppError.js';

export const ROLES = Object.freeze({
  ADMIN: 'Admin',
  SALES_MANAGER: 'Sales Manager',
  SALES_REP: 'Sales Representative',
  MARKETING_MANAGER: 'Marketing Manager',
});

export const ALL_ROLES = Object.freeze(Object.values(ROLES));

export function requireRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHENTICATED'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Role '${req.user.role}' is not authorized to perform this action.`,
          403,
          'FORBIDDEN'
        )
      );
    }

    return next();
  };
}
