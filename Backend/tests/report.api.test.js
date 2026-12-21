import { randomBytes, randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../index.js';
import { SESSION_COOKIE } from '../src/config/auth.js';
import { prisma } from '../src/config/db.js';
import { generateToken } from '../src/utils/token.js';

vi.mock('../src/config/db.js', () => ({
  prisma: { user: { findUnique: vi.fn() }, reading: { findMany: vi.fn() } },
}));

const userId = randomUUID();
let cookie;

beforeEach(() => {
  vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
  prisma.user.findUnique.mockResolvedValue({ role: 'PATIENT' });
  cookie = SESSION_COOKIE + '=' + generateToken(userId);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

function getReports(query) {
  return request(app).get('/api/reports').set('Cookie', cookie).query(query);
}

function reading(date, slot, value) {
  return { id: randomUUID(), date: new Date(date), slot, value, updatedAt: new Date(date) };
}

describe('GET /api/reports', () => {
  it('uses one query for the signed-in user and counts each reading in the right reports', async () => {
    const morning = reading('2024-03-15', 'MORNING_FASTING', 90);
    const lunch = reading('2024-03-15', 'AFTER_LUNCH', 142);
    prisma.reading.findMany.mockResolvedValue([
      reading('2024-02-29', 'AFTER_DINNER', 120),
      reading('2024-03-01', 'MORNING_FASTING', 100),
      morning, lunch,
    ]);

    const res = await getReports({ date: '2024-03-15' }).expect(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body.success).toBe(true);
    expect(prisma.reading.findMany).toHaveBeenCalledTimes(1);
    expect(prisma.reading.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId, date: { gte: new Date('2024-02-01'), lte: new Date('2024-03-15') } },
      orderBy: [{ date: 'asc' }, { slot: 'asc' }],
    }));
    expect(res.body.data.daily).toEqual({
      date: '2024-03-15', count: 2, lowest: 90, highest: 142, average: 116,
      readings: [
        { id: morning.id, slot: morning.slot, value: 90, updatedAt: morning.updatedAt.toISOString() },
        { id: lunch.id, slot: lunch.slot, value: 142, updatedAt: lunch.updatedAt.toISOString() },
      ],
    });
    expect(res.body.data.monthToDate).toEqual({
      startDate: '2024-03-01', endDate: '2024-03-15',
      count: 3, lowest: 90, highest: 142, average: 110.7,
    });
    expect(res.body.data.previousMonth).toEqual({
      startDate: '2024-02-01', endDate: '2024-02-29',
      count: 1, lowest: 120, highest: 120, average: 120,
    });
  });

  it('handles the year boundary and returns null statistics for empty periods', async () => {
    prisma.reading.findMany.mockResolvedValue([]);
    const res = await getReports({ date: '2024-01-01' }).expect(200);
    const empty = { count: 0, lowest: null, highest: null, average: null };
    expect(res.body.data).toEqual({
      daily: { date: '2024-01-01', ...empty, readings: [] },
      monthToDate: { startDate: '2024-01-01', endDate: '2024-01-01', ...empty },
      previousMonth: { startDate: '2023-12-01', endDate: '2023-12-31', ...empty },
    });
  });

  it('keeps earlier readings in the month even when the selected day is empty', async () => {
    prisma.reading.findMany.mockResolvedValue([reading('2024-04-01', 'AFTER_LUNCH', 120)]);
    const res = await getReports({ date: '2024-04-02' }).expect(200);
    expect(res.body.data.daily.readings).toEqual([]);
    expect(res.body.data.monthToDate.average).toBe(120);
  });

  it.each([
    { date: '2024-03-15', page: '1', limit: '20' },
    {}, { date: '' }, { date: '2023-02-29' }, { date: '2999-01-01' },
    { date: ['2024-03-01', '2024-03-02'] }, { date: '2024-03-15', userId: randomUUID() },
  ])('rejects invalid query %j before querying the database', async (query) => {
    const res = await getReports(query).expect(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(prisma.reading.findMany).not.toHaveBeenCalled();
  });

  it('requires a session', async () => {
    await request(app).get('/api/reports?date=2024-03-15').expect(401);
    expect(prisma.reading.findMany).not.toHaveBeenCalled();
  });
});
