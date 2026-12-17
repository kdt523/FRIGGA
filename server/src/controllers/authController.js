import { User } from '../models/User.js';
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  authenticate,
  registerUser,
  signToken,
} from '../services/authService.js';
import { AppError } from '../utils/AppError.js';

const toPublicUser = (user) => ({ id: user._id, name: user.name, email: user.email });

export function createAuthController({ jwtSecret, secureCookies }) {
  // httpOnly keeps the token away from page scripts; sameSite blocks cross-site requests.
  const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: secureCookies, path: '/' };

  const startSession = (res, user) =>
    res.cookie(SESSION_COOKIE, signToken(user._id, jwtSecret), {
      ...cookieOptions,
      maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
    });

  return {
    async register(req, res) {
      const user = await registerUser(req.valid.body);
      startSession(res, user).status(201).json({ user: toPublicUser(user) });
    },
    async login(req, res) {
      const user = await authenticate(req.valid.body);
      startSession(res, user).json({ user: toPublicUser(user) });
    },
    logout(_req, res) {
      res.clearCookie(SESSION_COOKIE, cookieOptions).status(204).end();
    },
    async me(req, res) {
      const user = await User.findById(req.userId);
      if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Sign in to continue');
      res.json({ user: toPublicUser(user) });
    },
  };
}
