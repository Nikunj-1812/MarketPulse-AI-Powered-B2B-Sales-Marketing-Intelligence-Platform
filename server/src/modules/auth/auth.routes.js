import { Router } from 'express';
import { optionalAuth, requireAuth } from '../../middleware/auth.middleware.js';
import { authRateLimiter } from '../../middleware/rateLimiter.js';
import { validate } from '../../middleware/validate.js';
import * as authController from './auth.controller.js';
import {
  activateAccountSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from './auth.validation.js';

const router = Router();

router.post(
  '/register',
  authRateLimiter,
  validate({ body: registerSchema }),
  authController.register
);
router.post(
  '/login',
  authRateLimiter,
  validate({ body: loginSchema }),
  authController.login
);
router.post('/logout', optionalAuth, authController.logout);

router.post(
  '/activate',
  authRateLimiter,
  validate({ body: activateAccountSchema }),
  authController.activate
);
router.post(
  '/forgot-password',
  authRateLimiter,
  validate({ body: forgotPasswordSchema }),
  authController.forgotPassword
);
router.post(
  '/reset-password',
  authRateLimiter,
  validate({ body: resetPasswordSchema }),
  authController.resetPassword
);

router.get('/me', requireAuth, authController.getMe);
router.put(
  '/profile',
  requireAuth,
  validate({ body: updateProfileSchema }),
  authController.updateProfile
);
router.patch(
  '/profile',
  requireAuth,
  validate({ body: updateProfileSchema }),
  authController.updateProfile
);
router.post(
  '/change-password',
  requireAuth,
  authRateLimiter,
  validate({ body: changePasswordSchema }),
  authController.changePassword
);
router.put(
  '/change-password',
  requireAuth,
  authRateLimiter,
  validate({ body: changePasswordSchema }),
  authController.changePassword
);

export default router;
