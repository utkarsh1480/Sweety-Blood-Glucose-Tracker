import { randomBytes, randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../index.js';
import { prisma } from '../src/config/db.js';
import { generateToken } from '../src/utils/token.js';

// Exercise the mounted Express routes, validators, services and middleware together.
vi.mock('../src/config/db.js', () => ({
  prisma: { user: { findUnique: vi.fn(), create: vi.fn() } },
}));

const input = { name: 'Sam', email: 'sam@example.com', password: 'a real passphrase' };
const profile = { id: randomUUID(), name: input.name, email: input.email, role: 'PATIENT', createdAt: new Date() };

beforeEach(() => {
  vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

function expectError(response, status, code) {
  expect(response.status).toBe(status);
  expect(response.headers['content-type']).toContain('application/json');
  expect(response.headers['cache-control']).toBe('no-store');
  expect(response.body).toEqual({ success: false, code, message: expect.any(String) });
  expect(response.headers['set-cookie']).toBeUndefined();
}

describe('mounted authentication API', () => {
  it('round-trips a mixed-case signup through login, profile and logout', async () => {
    const browser = request.agent(app);
    const mixed = { ...input, email: '  Sam@EXAMPLE.com  ' };
    prisma.user.findUnique.mockResolvedValueOnce(null);
    prisma.user.create.mockResolvedValue(profile);

    const registration = await browser.post('/api/auth/register').send(mixed).expect(201);
    expect(registration.body.data.user.role).toBe('PATIENT');
    expect(registration.headers['set-cookie']).toBeUndefined();
    const { data } = prisma.user.create.mock.calls[0][0];
    expect(data.email).toBe(input.email);

    prisma.user.findUnique.mockResolvedValueOnce({ ...profile, passwordHash: data.passwordHash });
    const login = await browser.post('/api/auth/login').send(mixed).expect(200);
    expect(prisma.user.findUnique).toHaveBeenLastCalledWith(expect.objectContaining({
      where: { email: input.email },
    }));
    expect(login.body.data.user.role).toBe('PATIENT');
    expect(login.body.data.user).not.toHaveProperty('passwordHash');
    expect(login.body.data).not.toHaveProperty('token');

    prisma.user.findUnique.mockResolvedValueOnce(profile);
    const me = await browser.get('/api/auth/getMe').query({ userId: randomUUID() }).expect(200);
    expect(me.body.data.user.role).toBe('PATIENT');
    expect(me.body.data.user.id).toBe(profile.id);
    expect(prisma.user.findUnique).toHaveBeenLastCalledWith(expect.objectContaining({
      where: { id: profile.id },
    }));

    await browser.post('/api/auth/logout').expect(200);
    expectError(await browser.get('/api/auth/getMe'), 401, 'UNAUTHENTICATED');
  });

  it('rejects a role supplied during signup before accessing the database', async () => {
    const response = await request(app).post('/api/auth/register').send({ ...input, role: 'DOCTOR' });
    expectError(response, 400, 'VALIDATION_ERROR');
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('detects duplicate emails after trimming and lowercasing', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({ id: profile.id });
    const res = await request(app).post('/api/auth/register')
      .send({ ...input, email: ' SAM@Example.com ' });
    expectError(res, 409, 'EMAIL_ALREADY_EXISTS');
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it.each([
    ['blank password', { password: ' '.repeat(8) }],
    ['tab in password', { password: 'test\tphrase' }],
    ['line break in password', { password: 'test\nphrase' }],
    ['short password', { password: '🙂'.repeat(7) }],
    ['over 72 bytes', { password: 'a'.repeat(73) }],
    ['over 72 bytes in UTF-8', { password: 'é'.repeat(37) }],
    ['missing email', { email: undefined }],
    ['malformed email', { email: 'invalid' }],
    ['email longer than 255 characters', { email: 'a'.repeat(250) + '@example.com' }],
  ])('rejects %s before a database call on both routes', async (_, overrides) => {
    for (const route of ['register', 'login']) {
      const res = await request(app).post('/api/auth/' + route).send({ ...input, ...overrides });
      expectError(res, 400, 'VALIDATION_ERROR');
    }
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('maps incorrect credentials to a generic 401', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);
    const res = await request(app).post('/api/auth/login').send(input);
    expectError(res, 401, 'INVALID_CREDENTIALS');
    expect(res.body.message).toBe('Invalid email or password.');
  });

  it('protects both profile paths with the same cookie middleware', async () => {
    for (const route of ['me', 'getMe']) {
      const res = await request(app).get('/api/auth/' + route).set('Cookie', 'sweety_session=invalid');
      expectError(res, 401, 'INVALID_TOKEN');
    }
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('rejects a valid session when the account no longer exists', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);
    const res = await request(app).get('/api/auth/me')
      .set('Cookie', 'sweety_session=' + generateToken(profile.id));
    expectError(res, 401, 'USER_NOT_FOUND');
  });

  it('returns JSON for invalid and oversized request bodies', async () => {
    const bad = await request(app).post('/api/auth/login').type('json').send('{"email":');
    expectError(bad, 400, 'INVALID_JSON');
    const large = await request(app).post('/api/auth/register').send({ name: 'x'.repeat(104000) });
    expectError(large, 413, 'PAYLOAD_TOO_LARGE');
  });

  it('keeps private details out of unexpected errors', async () => {
    prisma.user.findUnique.mockRejectedValueOnce(new Error('private database details'));
    const res = await request(app).post('/api/auth/login').send(input);
    expectError(res, 500, 'INTERNAL_SERVER_ERROR');
    expect(res.text).not.toContain('private database details');
  });
});
