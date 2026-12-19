import { registerUser, loginUser, getCurrentUser } from '../Services/auth.service.js';
import { SESSION_COOKIE, SESSION_TTL_SECONDS } from '../config/auth.js';
import { ApiError } from '../utils/ApiError.js';

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  };
}

export async function register(req, res) {
  const user = await registerUser(req.body);

  res.set('Cache-Control', 'no-store');
  return res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: { user },
  });
}

export async function login(req, res) {
  const { user, token } = await loginUser(req.body);
  
  res.cookie(SESSION_COOKIE, token, {
    ...cookieOptions(),
    maxAge: SESSION_TTL_SECONDS * 1000, 
  });

  res.set('Cache-Control', 'no-store');
  return res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    data: { user },
  });
}

export function logout(req, res) {
  res.clearCookie(SESSION_COOKIE, cookieOptions());
  res.set('Cache-Control', 'no-store');
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export async function getMe(req, res) {
   

  if (!req.userId) {
    throw new ApiError('UNAUTHENTICATED', 'Please sign in.');
  }

  const user = await getCurrentUser(req.userId);
  res.set('Cache-Control', 'no-store');
  return res.status(200).json({ success: true, data: { user } });
}
