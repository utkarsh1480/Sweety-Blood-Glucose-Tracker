import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { register, login, logout, getMe } from '../src/Controller/auth.controller.js';
import { registerUser, loginUser, getCurrentUser } from '../src/Services/auth.service.js';
import { ApiError } from '../src/utils/ApiError.js';

vi.mock('../src/Services/auth.service.js', () => ({
  registerUser: vi.fn(),
  loginUser: vi.fn(),
  getCurrentUser: vi.fn(),
}));

const user = {
  id: 'eec8ae15-85c5-4cc6-a636-b29d72498447',
  name: 'Sam',
  email: 'sam@example.com',
  createdAt: '2026-10-15T10:00:00.000Z',
};
const credentials = { email: user.email, password: 'sample password' };

// Test these handlers in isolation until the application router is mounted.
function testApp(verifiedId) {
  const app = express();
  app.use(express.json());
  app.post('/register', register);
  app.post('/login', login);
  app.post('/logout', logout);
  app.get('/me', (req, _res, next) => {
    req.userId = verifiedId;
    next();
  }, getMe);

  const onError = vi.fn();
  app.use((error, _req, res, _next) => {
    onError(error);
    res.sendStatus(500);
  });
  return { app, onError };
}

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

describe('auth controllers', () => {
  it('registers an account without creating a session', async () => {
    const { app } = testApp();
    const input = { ...credentials, name: user.name };
    registerUser.mockResolvedValue(user);
    const res = await request(app).post('/register').send(input).expect(201);
    expect(registerUser).toHaveBeenCalledWith(input);
    expect(res.body).toMatchObject({ success: true, data: { user } });
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it.each(['development', 'production'])('sets a one-hour HTTP-only cookie in %s', async (env) => {
    vi.stubEnv('NODE_ENV', env);
    const { app } = testApp();
    loginUser.mockResolvedValue({ user, token: 'test-signed-token' });
    const res = await request(app).post('/login').send(credentials).expect(200);
    expect(loginUser).toHaveBeenCalledWith(credentials);
    expect(res.body.data).toEqual({ user });
    expect(res.text).not.toContain('test-signed-token');
    expect(res.headers['cache-control']).toBe('no-store');
    const flags = res.headers['set-cookie'][0].split('; ');
    expect(flags).toEqual(expect.arrayContaining([
      'sweety_session=test-signed-token', 'Max-Age=3600', 'HttpOnly', 'SameSite=Strict', 'Path=/',
    ]));
    expect(flags.includes('Secure')).toBe(env === 'production');
  });

  it('expires the same cookie on logout even without a current session', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { app } = testApp();
    const res = await request(app).post('/logout').expect(200);
    expect(res.body.success).toBe(true);
    const flags = res.headers['set-cookie'][0].split('; ');
    expect(flags).toEqual(expect.arrayContaining([
      'sweety_session=', 'HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/',
    ]));
    const expires = flags.find((flag) => flag.startsWith('Expires='));
    expect(Date.parse(expires.slice('Expires='.length))).toBeLessThan(Date.now());
  });

  it('gets the verified profile even if the query requests a different ID', async () => {
    const { app } = testApp(user.id);
    getCurrentUser.mockResolvedValue(user);
    const res = await request(app).get('/me?userId=someone-else').expect(200);
    expect(getCurrentUser).toHaveBeenCalledWith(user.id);
    expect(res.body).toEqual({ success: true, data: { user } });
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('rejects a profile lookup when no identity was verified', async () => {
    const { app, onError } = testApp();
    await request(app).get('/me').query({ userId: user.id });
    expect(getCurrentUser).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'UNAUTHENTICATED' }));
  });

  it('forwards login errors to Express without setting a session', async () => {
    const { app, onError } = testApp();
    const error = new ApiError('INVALID_CREDENTIALS', 'Invalid email or password.');
    loginUser.mockRejectedValue(error);
    const res = await request(app).post('/login').send(credentials);
    expect(onError).toHaveBeenCalledWith(error);
    expect(res.headers['set-cookie']).toBeUndefined();
  });
});
