import { SESSION_COOKIE, verifyToken } from '../services/authService.js';
import { AppError } from '../utils/AppError.js';

export const requireAuth = (jwtSecret) => (req, _res, next) => {
  const userId = verifyToken(req.cookies?.[SESSION_COOKIE], jwtSecret);
  if (!userId) throw new AppError(401, 'UNAUTHENTICATED', 'Sign in to continue');
  req.userId = userId;
  next();
};
