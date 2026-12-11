import { Router } from 'express';
import { upload } from '../../config/upload.js';
import { env } from '../../config/env.js';
import { getAuthCookieOptions, getClearCookieOptions } from '../../config/cookies.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { authRateLimiter } from '../../middleware/rateLimiter.js';
import { validate } from '../../middleware/validate.js';
import { AppError } from '../../shared/errors/AppError.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import * as authService from '../auth/auth.service.js';
import { changePasswordSchema } from '../auth/auth.validation.js';
import * as profileService from './profile.service.js';

const router = Router();
router.use(requireAuth);

const meta = (req) => ({
  requestId: req.requestId || '',
  ip: req.ip || '',
  userAgent: req.headers['user-agent'] || '',
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const user = await profileService.getFullProfile(req.user._id);
    return sendSuccess(res, { user });
  })
);

router.patch(
  '/',
  validate({ body: profileService.updateProfileDetailsSchema }),
  asyncHandler(async (req, res) => {
    const user = await profileService.updatePersonalProfile(req.user._id, req.body, meta(req));
    return sendSuccess(res, { user });
  })
);

router.post(
  '/avatar',
  upload.single('avatar'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError('Please select a PNG, JPG, or WebP image file.', 400, 'VALIDATION_ERROR');
    }
    if (!req.file.mimetype.startsWith('image/')) {
      throw new AppError('Profile pictures must be PNG, JPG, or WebP images.', 400, 'UNSUPPORTED_FILE_TYPE');
    }
    const avatarUrl = `/uploads/${req.file.filename}`;
    const user = await profileService.updateAvatarPath(req.user._id, avatarUrl, meta(req));
    return sendSuccess(res, { user, avatarUrl });
  })
);

router.patch(
  '/password',
  authRateLimiter,
  validate({ body: changePasswordSchema }),
  asyncHandler(async (req, res) => {
    const { user, accessToken } = await authService.changePassword(
      req.user._id,
      req.body,
      meta(req)
    );
    res.cookie(env.COOKIE_NAME, accessToken, getAuthCookieOptions());
    return sendSuccess(res, { user, accessToken, message: 'Password updated successfully.' });
  })
);

router.get(
  '/preferences',
  asyncHandler(async (req, res) => {
    const user = await profileService.getFullProfile(req.user._id);
    return sendSuccess(res, {
      notificationPreferences: user.notificationPreferences,
      appearancePreferences: user.appearancePreferences,
    });
  })
);

router.patch(
  '/preferences',
  validate({ body: profileService.preferencesSchema }),
  asyncHandler(async (req, res) => {
    const prefs = await profileService.updateUserPreferences(req.user._id, req.body, meta(req));
    return sendSuccess(res, prefs);
  })
);

router.get(
  '/sessions',
  asyncHandler(async (req, res) => {
    const items = await profileService.listUserSessions(req.user._id, req.sessionId);
    return sendSuccess(res, { items });
  })
);

router.delete(
  '/sessions/:id',
  asyncHandler(async (req, res) => {
    const result = await profileService.revokeSingleSession(req.user._id, req.params.id, meta(req));
    return sendSuccess(res, result);
  })
);

router.post(
  '/sessions/revoke-all',
  asyncHandler(async (req, res) => {
    const result = await profileService.revokeAllUserSessions(req.user._id, meta(req));
    res.clearCookie(env.COOKIE_NAME, getClearCookieOptions());
    return sendSuccess(res, result);
  })
);

router.get(
  '/activity',
  asyncHandler(async (req, res) => {
    const activity = await profileService.getPersonalActivity(req.user._id);
    return sendSuccess(res, activity);
  })
);

export default router;
