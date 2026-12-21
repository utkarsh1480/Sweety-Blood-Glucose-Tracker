import { randomBytes, randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import app from '../index.js';
import { SESSION_COOKIE } from '../src/config/auth.js';
import { prisma } from '../src/config/db.js';
import { requireRole } from '../src/Middleware/role.middleware.js';
import { generateToken } from '../src/utils/token.js';

vi.mock('../src/config/db.js', () => ({
  prisma: { user: { findUnique: vi.fn() }, reading: { findMany: vi.fn() } },
}));

const userId = randomUUID();
let cookie;

beforeEach(() => {
  vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
  cookie = SESSION_COOKIE + '=' + generateToken(userId);
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

it('requires a valid session before looking up the role', async () => {
  await request(app).get('/api/readings').expect(401);
  expect(prisma.user.findUnique).not.toHaveBeenCalled();
});

it('rejects an old session if the user no longer exists', async () => {
  prisma.user.findUnique.mockResolvedValue(null);
  const response = await request(app).get('/api/readings').set('Cookie', cookie).expect(401);
  expect(response.body.code).toBe('USER_NOT_FOUND');
});

it('applies a role change on the next request with the same cookie', async () => {
  prisma.user.findUnique.mockResolvedValueOnce({ role: 'PATIENT' });
  prisma.reading.findMany.mockResolvedValue([]);
  await request(app).get('/api/readings').set('Cookie', cookie).expect(200);
  expect(prisma.user.findUnique).toHaveBeenCalledWith({
    where: { id: userId },
    select: { role: true },
  });

  prisma.user.findUnique.mockResolvedValueOnce({ role: 'DOCTOR' });
  await request(app).get('/api/readings?role=PATIENT').set('Cookie', cookie).expect(403);
  expect(prisma.reading.findMany).toHaveBeenCalledTimes(1);
});

it.each([
  ['post', '/api/readings'],
  ['get', '/api/readings/' + randomUUID()],
  ['patch', '/api/readings/' + randomUUID()],
  ['delete', '/api/readings/' + randomUUID()],
  ['get', '/api/reports?date=2024-02-29'],
])('blocks doctors from patient routes %s %s', async (method, path) => {
  prisma.user.findUnique.mockResolvedValue({ role: 'DOCTOR' });
  const response = await request(app)[method](path).set('Cookie', cookie).expect(403);
  expect(response.body.code).toBe('FORBIDDEN');
  expect(prisma.reading.findMany).not.toHaveBeenCalled();
});

it('allows a doctor through a doctor-only guard', async () => {
  prisma.user.findUnique.mockResolvedValue({ role: 'DOCTOR' });
  const next = vi.fn();
  await requireRole('DOCTOR')({ userId }, {}, next);
  expect(next).toHaveBeenCalledOnce();
});
