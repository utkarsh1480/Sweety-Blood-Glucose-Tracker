import { SESSION_COOKIE } from '../config/auth.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyToken } from '../utils/token.js';

export function authMiddleware(req, _res, next) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) {
    throw new ApiError('UNAUTHENTICATED', 'Please sign in.');
  }

  req.userId = verifyToken(token);
  next();
}
