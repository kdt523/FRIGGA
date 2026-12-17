import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export const SESSION_COOKIE = 'stockroom_session';
export const SESSION_DAYS = 7;
const BCRYPT_ROUNDS = 12;

// Compared against when the email is unknown, so both cases take similar time
// and response speed does not reveal which emails have accounts.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', BCRYPT_ROUNDS);

export async function registerUser({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  return User.create({ name, email, passwordHash });
}

export async function authenticate({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  }
  return user;
}

export function signToken(userId, secret) {
  return jwt.sign({}, secret, { subject: String(userId), expiresIn: `${SESSION_DAYS}d` });
}

/** Returns the user id, or null if the token is missing, expired or tampered with. */
export function verifyToken(token, secret) {
  if (!token) return null;
  try {
    return jwt.verify(token, secret, { algorithms: ['HS256'] }).sub;
  } catch {
    return null;
  }
}
