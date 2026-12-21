import { prisma } from '../config/db.js';
import { validateLogin, validateRegistration } from '../Validator/auth.validator.js';
import { ApiError } from '../utils/ApiError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { generateToken } from '../utils/token.js';

const publicFields = { id: true, name: true, email: true, role: true, createdAt: true };

function duplicateEmailError() {
  return new ApiError('EMAIL_ALREADY_EXISTS', 'An account with this email already exists.');
}

export async function registerUser(input) {
  const { name, email, password } = validateRegistration(input);
  const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existingUser) throw duplicateEmailError();

  const passwordHash = await hashPassword(password);
  try {
    return await prisma.user.create({
      data: { name, email, passwordHash },
      select: publicFields,
    });
  } catch (error) {
    if (error.code === 'P2002') throw duplicateEmailError();
    throw error;
  }
}

export async function loginUser(input) {
  const { email, password } = validateLogin(input);

  const account = await prisma.user.findUnique({
    where: { email },
    select: { ...publicFields, passwordHash: true },
  });

  const valid = await verifyPassword(password, account?.passwordHash);
  if (!account || !valid) {
    throw new ApiError('INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const { passwordHash, ...user } = account;
  return { user, token: generateToken(user.id) };
}

export async function getCurrentUser(userId) {

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: publicFields,
  });
  if (!user) throw new ApiError('USER_NOT_FOUND', 'Please sign in again.');
  return user;
}
