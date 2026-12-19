import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { SESSION_TTL_SECONDS } from '../config/auth.js';
import { ApiError } from './ApiError.js';

const issuer = 'sweety-api';
const algorithm = 'HS256';

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret.trim()) < 32) {
    throw new Error('Set JWT_SECRET to at least 32 random bytes in Backend/.env.');
  }
  return secret;
}

export function generateToken(userId) {
  return jwt.sign({}, getSecret(), {
    algorithm,
    issuer,
    subject: userId,
    expiresIn: SESSION_TTL_SECONDS,
  });
}

// Return the verified user ID for the authentication middleware.
export function verifyToken(token) {
  const secret = getSecret();
  const invalidToken = new ApiError('INVALID_TOKEN', 'Please sign in again.');

  let claims;
  try {
    claims = jwt.verify(token, secret, { algorithms: [algorithm], issuer });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) throw invalidToken;
    throw error;
  }

  if (!z.uuid().safeParse(claims.sub).success || !Number.isInteger(claims.exp)) {
    throw invalidToken;
  }
  return claims.sub;
}
