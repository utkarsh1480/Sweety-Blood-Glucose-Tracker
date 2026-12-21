import { randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../src/config/db.js';
import { getCurrentUser, loginUser, registerUser } from '../src/Services/auth.service.js';
import { generateToken, verifyToken } from '../src/utils/token.js';

vi.mock('../src/config/db.js', () => ({
  prisma: { user: { findUnique: vi.fn(), create: vi.fn() } },
}));

const user = { id: randomUUID(), name: 'Sam', email: 'sam@example.com', role: 'PATIENT', createdAt: new Date() };
const credentials = { email: ' Sam@Example.com ', password: '  sample passphrase  ' };
const registration = { ...credentials, name: ' Sam ' };
const publicFields = { id: true, name: true, email: true, role: true, createdAt: true };

beforeEach(() => {
  vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('registerUser', () => {
  it('normalizes the profile, hashes the exact password and selects safe fields', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue(user);
    const result = await registerUser({ ...registration, id: randomUUID() });

    const { data, select } = prisma.user.create.mock.calls[0][0];
    expect(data).toEqual({ name: user.name, email: user.email, passwordHash: expect.any(String) });
    expect(bcrypt.getRounds(data.passwordHash)).toBe(12);
    expect(await bcrypt.compare(credentials.password, data.passwordHash)).toBe(true);
    expect(select).toEqual(publicFields);
    expect(result).toEqual(user);
  });

  it('rejects a duplicate email after normalization', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: user.id });
    await expect(registerUser(registration)).rejects.toMatchObject({ code: 'EMAIL_ALREADY_EXISTS' });
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: user.email }, select: { id: true },
    });
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('handles two registrations racing to create the same email', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockRejectedValue({ code: 'P2002' });
    await expect(registerUser(registration)).rejects.toMatchObject({ code: 'EMAIL_ALREADY_EXISTS' });
  });

  it.each([
    ['blank name', { name: ' ' }],
    ['invalid email', { email: 'invalid' }],
    ['short password', { password: '1234567' }],
    ['over 72 UTF-8 bytes', { password: 'é'.repeat(37) }],
  ])('rejects %s before touching the database', async (_, fields) => {
    await expect(registerUser({ ...registration, ...fields })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });
});

describe('loginUser', () => {
  it('returns only the public profile and a signed one-hour token', async () => {
    const passwordHash = await bcrypt.hash(credentials.password, 4);
    prisma.user.findUnique.mockResolvedValue({ ...user, passwordHash });
    const result = await loginUser(credentials);
    expect(result.user).toEqual(user);
    expect(verifyToken(result.token)).toBe(user.id);
    const claims = jwt.decode(result.token);
    expect(claims.exp - claims.iat).toBe(3600);
    expect(Object.keys(claims).sort()).toEqual(['exp', 'iat', 'iss', 'sub']);
  });

  it('uses the same error for a wrong password and an unknown account', async () => {
    const passwordHash = await bcrypt.hash('a different password', 4);
    prisma.user.findUnique.mockResolvedValueOnce({ ...user, passwordHash }).mockResolvedValueOnce(null);
    const error = { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' };
    await expect(loginUser(credentials)).rejects.toMatchObject(error);
    await expect(loginUser(credentials)).rejects.toMatchObject(error);
  });

  it('rejects passwords that bcrypt would truncate', async () => {
    await expect(loginUser({ ...credentials, password: 'x'.repeat(73) }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

describe('getCurrentUser', () => {
  it('selects public fields for the authenticated user ID', async () => {
    prisma.user.findUnique.mockResolvedValue(user);
    expect(await getCurrentUser(user.id)).toEqual(user);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: user.id }, select: publicFields,
    });
  });

  it('rejects an account that no longer exists', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(getCurrentUser(user.id)).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
  });
});

describe('access tokens', () => {
  it('rejects an expired token', () => {
    vi.useFakeTimers();
    const token = generateToken(user.id);
    vi.advanceTimersByTime(3600_000);
    expect(() => verifyToken(token)).toThrowError(expect.objectContaining({ code: 'INVALID_TOKEN' }));
  });

  it('rejects a token signed using another secret', () => {
    const token = generateToken(user.id);
    vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
    expect(() => verifyToken(token)).toThrowError(expect.objectContaining({ code: 'INVALID_TOKEN' }));
  });

  it('refuses to sign tokens without a configured secret', () => {
    vi.stubEnv('JWT_SECRET', '');
    expect(() => generateToken(user.id)).toThrow('JWT_SECRET');
  });
});
