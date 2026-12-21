import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

export function requireRole(allowedRole) {
  return async function checkRole(req, res, next) {
    if (!req.userId) {
      throw new ApiError('UNAUTHENTICATED', 'Please sign in.');
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { role: true },
    });

    if (!user) {
      throw new ApiError('USER_NOT_FOUND', 'Please sign in again.');
    }

    if (user.role !== allowedRole) {
      throw new ApiError('FORBIDDEN', 'You do not have permission to access this resource.');
    }

    next();
  };
}
