import { AppError } from '../shared/errors/AppError.js';

export const ROLES = Object.freeze({
  ADMIN: 'Admin',
  SALES_MANAGER: 'Sales Manager',
  SALES_REP: 'Sales Representative',
  MARKETING_MANAGER: 'Marketing Manager',
});

export const ALL_ROLES = Object.freeze(Object.values(ROLES));

export const PERMISSIONS = Object.freeze({
  USERS_VIEW: 'users.view',
  USERS_CREATE: 'users.create',
  USERS_APPROVE: 'users.approve',
  USERS_REJECT: 'users.reject',
  USERS_UPDATE: 'users.update',
  USERS_ASSIGN_ROLE: 'users.assign_role',
  USERS_SUSPEND: 'users.suspend',
  USERS_DEACTIVATE: 'users.deactivate',
  USERS_RESET_PASSWORD: 'users.reset_password',
  TEAMS_VIEW: 'teams.view',
  TEAMS_MANAGE: 'teams.manage',
  COMPANIES_VIEW: 'companies.view',
  COMPANIES_CREATE: 'companies.create',
  COMPANIES_UPDATE: 'companies.update',
  LEADS_VIEW: 'leads.view',
  LEADS_CREATE: 'leads.create',
  LEADS_ASSIGN: 'leads.assign',
  CAMPAIGNS_MANAGE: 'campaigns.manage',
  ANALYTICS_VIEW: 'analytics.view',
  AUDIT_LOGS_VIEW: 'audit_logs.view',
  SETTINGS_MANAGE: 'settings.manage',
  PROFILE_MANAGE: 'profile.manage',
});

export const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.ADMIN]: Object.freeze(Object.values(PERMISSIONS)),
  [ROLES.SALES_MANAGER]: Object.freeze([
    PERMISSIONS.USERS_VIEW,
    PERMISSIONS.TEAMS_VIEW,
    PERMISSIONS.COMPANIES_VIEW,
    PERMISSIONS.COMPANIES_CREATE,
    PERMISSIONS.COMPANIES_UPDATE,
    PERMISSIONS.LEADS_VIEW,
    PERMISSIONS.LEADS_CREATE,
    PERMISSIONS.LEADS_ASSIGN,
    PERMISSIONS.ANALYTICS_VIEW,
    PERMISSIONS.PROFILE_MANAGE,
  ]),
  [ROLES.SALES_REP]: Object.freeze([
    PERMISSIONS.COMPANIES_VIEW,
    PERMISSIONS.LEADS_VIEW,
    PERMISSIONS.LEADS_CREATE,
    PERMISSIONS.ANALYTICS_VIEW,
    PERMISSIONS.PROFILE_MANAGE,
  ]),
  [ROLES.MARKETING_MANAGER]: Object.freeze([
    PERMISSIONS.COMPANIES_VIEW,
    PERMISSIONS.CAMPAIGNS_MANAGE,
    PERMISSIONS.ANALYTICS_VIEW,
    PERMISSIONS.PROFILE_MANAGE,
  ]),
});

export function getUserPermissions(role) {
  return ROLE_PERMISSIONS[role] || [];
}

export function hasPermission(role, permission) {
  return getUserPermissions(role).includes(permission);
}

export function getPermissionMatrix() {
  return {
    roles: ALL_ROLES,
    permissions: Object.values(PERMISSIONS),
    matrix: ROLE_PERMISSIONS,
  };
}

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

export function requirePermissions(...requiredPermissions) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHENTICATED'));
    }

    const granted = getUserPermissions(req.user.role);
    const missing = requiredPermissions.filter((perm) => !granted.includes(perm));
    if (missing.length > 0) {
      return next(
        new AppError(
          `Role '${req.user.role}' lacks required permission(s): ${missing.join(', ')}.`,
          403,
          'FORBIDDEN'
        )
      );
    }

    return next();
  };
}
