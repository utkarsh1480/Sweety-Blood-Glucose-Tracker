import { randomUUID } from 'node:crypto';
import { beforeEach, expect, it, vi } from 'vitest';
import { prisma } from '../src/config/db.js';
import {
  getDoctors, sendRequest, getMyRequests,
  getPatientRequests, respondToRequest, getMyPatients,
} from '../src/Services/doctorPatient.service.js';

vi.mock('../src/config/db.js', () => ({
  prisma: {
    user: { findUnique: vi.fn(), findMany: vi.fn() },
    doctorPatient: {
      findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(),
    },
  },
}));

const patientId = randomUUID();
const doctorId = randomUUID();
const requestId = randomUUID();
const requests = prisma.doctorPatient;

beforeEach(() => {
  vi.resetAllMocks();
  prisma.user.findUnique.mockResolvedValue({ role: 'PATIENT' });
});

it('rejects missing sessions and malformed IDs', async () => {
  await expect(getDoctors()).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
  await expect(sendRequest(patientId, 'bad')).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  await expect(respondToRequest(doctorId, 'bad', { status: 'ACCEPTED' }))
    .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  expect(prisma.user.findUnique).not.toHaveBeenCalled();
});

it.each([null, {}, { status: 'PENDING' }, { status: 'ACCEPTED', doctorId }])(
  'rejects invalid response %j', async input => {
    await expect(respondToRequest(doctorId, requestId, input))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(requests.update).not.toHaveBeenCalled();
  }
);

it('blocks the wrong role on both sides', async () => {
  await expect(getPatientRequests(patientId)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  prisma.user.findUnique.mockResolvedValue({ role: 'DOCTOR' });
  await expect(getMyRequests(doctorId)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  expect(requests.findMany).not.toHaveBeenCalled();
});

it('shows only this patient’s status beside each doctor', async () => {
  prisma.user.findMany.mockResolvedValue([
    { id: doctorId, name: 'Sam', receivedRequests: [] },
    { id: 'other', name: 'Sid', receivedRequests: [{ status: 'PENDING' }] },
  ]);
  expect(await getDoctors(patientId)).toEqual([
    { id: doctorId, name: 'Sam', status: null },
    { id: 'other', name: 'Sid', status: 'PENDING' },
  ]);
  expect(prisma.user.findMany.mock.calls[0][0].select.receivedRequests.where).toEqual({ patientId });
});

it('rejects a missing doctor', async () => {
  prisma.user.findUnique.mockResolvedValueOnce({ role: 'PATIENT' }).mockResolvedValueOnce(null);
  await expect(sendRequest(patientId, doctorId)).rejects.toMatchObject({ code: 'DOCTOR_NOT_FOUND' });
  expect(requests.create).not.toHaveBeenCalled();
});

it.each(['PENDING', 'ACCEPTED'])('prevents duplicate %s requests', async status => {
  requests.findUnique.mockResolvedValue({ id: requestId, status });
  await expect(sendRequest(patientId, doctorId)).rejects.toMatchObject({ code: 'REQUEST_CONFLICT' });
  expect(requests.create).not.toHaveBeenCalled();
  expect(requests.update).not.toHaveBeenCalled();
});

it('creates a new request using the two user IDs', async () => {
  requests.findUnique.mockResolvedValue(null);
  await sendRequest(patientId, doctorId);
  expect(requests.create.mock.calls[0][0].data).toEqual({ patientId, doctorId });
});

it('handles concurrent inserts as a conflict', async () => {
  requests.findUnique.mockResolvedValue(null);
  requests.create.mockRejectedValue({ code: 'P2002' });
  await expect(sendRequest(patientId, doctorId)).rejects.toMatchObject({ code: 'REQUEST_CONFLICT' });
});

it('reopens the rejected row instead of creating a duplicate', async () => {
  requests.findUnique.mockResolvedValue({ id: requestId, status: 'REJECTED' });
  await sendRequest(patientId, doctorId);
  expect(requests.update.mock.calls[0][0]).toMatchObject({
    where: { id: requestId, status: 'REJECTED' }, data: { status: 'PENDING' },
  });
  expect(requests.create).not.toHaveBeenCalled();
});

it.each(['ACCEPTED', 'REJECTED'])('limits %s to the assigned doctor and pending state', async status => {
  prisma.user.findUnique.mockResolvedValue({ role: 'DOCTOR' });
  await respondToRequest(doctorId, requestId, { status });
  expect(requests.update.mock.calls[0][0]).toMatchObject({
    where: { id: requestId, doctorId, status: 'PENDING' }, data: { status },
  });
});

it('does not reveal another doctor’s request', async () => {
  prisma.user.findUnique.mockResolvedValue({ role: 'DOCTOR' });
  requests.update.mockRejectedValue({ code: 'P2025' });
  await expect(respondToRequest(doctorId, requestId, { status: 'ACCEPTED' }))
    .rejects.toMatchObject({ code: 'REQUEST_NOT_FOUND' });
});

it('keeps sent, pending and accepted lists scoped to the signed-in user', async () => {
  requests.findMany.mockResolvedValue([]);
  await getMyRequests(patientId);
  prisma.user.findUnique.mockResolvedValue({ role: 'DOCTOR' });
  await getPatientRequests(doctorId);
  await getMyPatients(doctorId);
  const filters = requests.findMany.mock.calls.map(([query]) => query.where);
  expect(filters).toMatchObject([{ patientId }, { doctorId, status: 'PENDING' }, { doctorId, status: 'ACCEPTED' }]);
});
