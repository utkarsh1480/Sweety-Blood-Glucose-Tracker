import bcrypt from 'bcrypt';

const SALT_ROUNDS = 12;

export function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password, passwordHash) {
  if (!passwordHash) {
    // Do comparable work for an unknown email and an incorrect password.
    await hashPassword(password);
    return false;
  }

  return bcrypt.compare(password, passwordHash);
}
