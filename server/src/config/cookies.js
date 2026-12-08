import { env } from './env.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function getAuthCookieOptions({
  nodeEnv = env.NODE_ENV,
  crossSite = env.CROSS_SITE_COOKIES === 'true',
} = {}) {
  const isProd = nodeEnv === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd && crossSite ? 'none' : 'lax',
    path: '/',
    maxAge: SEVEN_DAYS_MS,
  };
}

export function getClearCookieOptions({
  nodeEnv = env.NODE_ENV,
  crossSite = env.CROSS_SITE_COOKIES === 'true',
} = {}) {
  const isProd = nodeEnv === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd && crossSite ? 'none' : 'lax',
    path: '/',
  };
}
