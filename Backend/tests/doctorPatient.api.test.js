import { randomBytes, randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import app from '../index.js';
import { SESSION_COOKIE } from '../src/config/auth.js';
import { prisma } from '../src/config/db.js';
import { generateToken } from '../src/utils/token.js';

vi.mock('../src/config/db.js', () => ({
  prisma: {
    user: { findUnique: vi.fn(), findMany: vi.fn() },
    doctorPatient: {
      findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn(), update: vi.fn(),
    },
  },
}));

const patientId = randomUUID();
const doctorId = randomUUID();
const requestId = randomUUID();
const sendPath = '/api/doctors/' + doctorId + '/requests';
const replyPath = '/api/patients/requests/' + requestId;
let patientCookie;
let doctorCookie;

beforeEach(() => {
  vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
  patientCookie = SESSION_COOKIE + '=' + generateToken(patientId);
  doctorCookie = SESSION_COOKIE + '=' + generateToken(doctorId);
  prisma.user.findUnique.mockImplementation(({ where }) => {
    if (where.id === patientId) return { id: patientId, role: 'PATIENT' };
    if (where.id === doctorId) return { id: doctorId, role: 'DOCTOR' };
    return null;
  });
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

it.each([
  ['get', '/api/doctors', 'PATIENT'],
  ['get', '/api/doctors/requests', 'PATIENT'],
  ['post', sendPath, 'PATIENT'],
  ['get', '/api/patients', 'DOCTOR'],
  ['get', '/api/patients/requests', 'DOCTOR'],
  ['patch', replyPath, 'DOCTOR'],
])('protects %s %s from missing and wrong-role sessions', async (method, path, role) => {
  const wrongCookie = role === 'PATIENT' ? doctorCookie : patientCookie;
  await request(app)[method](path).expect(401);
  await request(app)[method](path).set('Cookie', wrongCookie).expect(403);
});

it('lists doctors and sent requests for the signed-in patient', async () => {
  prisma.user.findMany.mockResolvedValue([{ id: doctorId, name: 'Sam', receivedRequests: [] }]);
  const list = await request(app).get('/api/doctors').set('Cookie', patientCookie).expect(200);
  expect(list.body.data.doctors).toEqual([{ id: doctorId, name: 'Sam', status: null }]);
  expect(list.headers['cache-control']).toBe('no-store');

  prisma.doctorPatient.findMany.mockResolvedValue([]);
  const sent = await request(app).get('/api/doctors/requests').set('Cookie', patientCookie).expect(200);
  expect(sent.body.data.requests).toEqual([]);
  expect(prisma.doctorPatient.findMany.mock.calls[0][0].where.patientId).toBe(patientId);
});

it('uses session and URL IDs even if the body supplies other IDs', async () => {
  prisma.doctorPatient.findUnique.mockResolvedValue(null);
  prisma.doctorPatient.create.mockResolvedValue({ id: requestId, status: 'PENDING' });
  const result = await request(app).post(sendPath).set('Cookie', patientCookie)
    .send({ patientId: randomUUID(), doctorId: randomUUID(), status: 'ACCEPTED' }).expect(201);
  expect(prisma.doctorPatient.create.mock.calls[0][0].data).toEqual({ patientId, doctorId });
  expect(result.body.data.request.status).toBe('PENDING');
});

it('reports invalid doctor IDs, missing doctors and duplicate requests', async () => {
  const send = path => request(app).post(path).set('Cookie', patientCookie);
  await send('/api/doctors/bad/requests').expect(400);
  await send('/api/doctors/' + randomUUID() + '/requests').expect(404);
  prisma.doctorPatient.findUnique.mockResolvedValue({ status: 'PENDING' });
  await send(sendPath).expect(409);
});

it('keeps pending requests separate from accepted patients', async () => {
  const patient = { id: patientId, name: 'Jo' };
  prisma.doctorPatient.findMany.mockResolvedValueOnce([{ id: requestId, patient }])
    .mockResolvedValueOnce([{ patient }]);
  const pending = await request(app).get('/api/patients/requests').set('Cookie', doctorCookie).expect(200);
  const accepted = await request(app).get('/api/patients').set('Cookie', doctorCookie).expect(200);
  expect(pending.body.data.requests[0].id).toBe(requestId);
  expect(accepted.body.data.patients).toEqual([patient]);
});

it.each(['ACCEPTED', 'REJECTED'])('responds with %s for the signed-in doctor', async status => {
  prisma.doctorPatient.update.mockResolvedValue({ id: requestId, status });
  const result = await request(app).patch(replyPath).set('Cookie', doctorCookie).send({ status }).expect(200);
  expect(result.body.data.request.status).toBe(status);
  expect(prisma.doctorPatient.update.mock.calls[0][0]).toMatchObject({
    where: { id: requestId, doctorId, status: 'PENDING' }, data: { status },
  });
});

it('rejects invalid decisions and hides unavailable requests', async () => {
  const reply = status => request(app).patch(replyPath).set('Cookie', doctorCookie).send({ status });
  await reply('PENDING').expect(400);
  prisma.doctorPatient.update.mockRejectedValue({ code: 'P2025' });
  await reply('ACCEPTED').expect(404);
});
