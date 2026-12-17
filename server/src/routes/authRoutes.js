import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { createAuthController } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../utils/AppError.js';
import { loginSchema, registerSchema } from '../validators/auth.js';

export function authRoutes({ jwtSecret, secureCookies, authRateLimit }) {
  const controller = createAuthController({ jwtSecret, secureCookies });
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: authRateLimit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new AppError(429, 'RATE_LIMITED', 'Too many attempts. Try again in a few minutes.')),
  });

  return Router()
    .post('/register', limiter, validate(registerSchema), controller.register)
    .post('/login', limiter, validate(loginSchema), controller.login)
    .post('/logout', controller.logout)
    .get('/me', requireAuth(jwtSecret), controller.me);
}
