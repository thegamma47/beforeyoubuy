import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  getUserById,
  loginUser,
  registerUser,
  requestPasswordReset,
  resetPassword,
  updateUserProfile,
} from '../services/auth.service.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  loginSchema,
  registerSchema,
  requestResetSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { clearAuthCookie, setAuthCookie } from '../utils/auth.js';
import { env } from '../config/env.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many authentication attempts. Please try again later.',
    },
  },
});

router.post(
  '/register',
  authLimiter,
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const { user, token } = await registerUser(req.body);
    setAuthCookie(res, token);
    res.status(201).json({ success: true, data: { user } });
  })
);

router.post(
  '/login',
  authLimiter,
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { user, token } = await loginUser(req.body);
    setAuthCookie(res, token);
    res.json({ success: true, data: { user } });
  })
);

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, data: { loggedOut: true } });
});

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const user = await getUserById(req.userId!);
    res.json({ success: true, data: { user } });
  })
);

router.put(
  '/me',
  requireAuth,
  validateBody(updateProfileSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const user = await updateUserProfile(req.userId!, req.body);
    res.json({ success: true, data: { user } });
  })
);

router.post(
  '/forgot-password',
  authLimiter,
  validateBody(requestResetSchema),
  asyncHandler(async (req, res) => {
    const result = await requestPasswordReset(req.body.email);
    res.json({ success: true, data: result });
  })
);

router.post(
  '/reset-password',
  authLimiter,
  validateBody(resetPasswordSchema),
  asyncHandler(async (req, res) => {
    const result = await resetPassword(req.body.token, req.body.newPassword);
    res.json({ success: true, data: result });
  })
);

export default router;
