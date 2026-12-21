import { randomBytes, randomUUID } from 'node:crypto';
import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as controller from '../src/Controller/reading.controller.js';
import * as readingService from '../src/Services/reading.service.js';
import { authMiddleware } from '../src/Middleware/auth.middleware.js';
import { errorHandler } from '../src/Middleware/error.middleware.js';
import { ApiError } from '../src/utils/ApiError.js';
import { SESSION_COOKIE } from '../src/config/auth.js';
import { generateToken } from '../src/utils/token.js';

vi.mock('../src/Services/reading.service.js', () => ({
  createReading: vi.fn(),
  getReadings: vi.fn(),
  getReadingById: vi.fn(),
  updateReading: vi.fn(),
  deleteReading: vi.fn(),
}));

// These routes exist only in the test app.
const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(authMiddleware);
app.post('/readings', controller.createReading);
app.get('/readings', controller.getReadings);
app.get('/readings/:id', controller.getReadingById);
app.patch('/readings/:id', controller.updateReading);
app.delete('/readings/:id', controller.deleteReading);
app.use(errorHandler);

const userId = randomUUID();
const id = randomUUID();
const input = { date: '2024-02-29', slot: 'AFTER_LUNCH', value: 110 };
const reading = { id, ...input };
let cookie;

beforeEach(() => {
  vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
  cookie = SESSION_COOKIE + '=' + generateToken(userId);
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

describe('reading controller', () => {
  it('creates a reading for the signed-in user', async () => {
    readingService.createReading.mockResolvedValue(reading);
    const res = await request(app).post('/readings').set('Cookie', cookie).send(input).expect(201);
    expect(readingService.createReading).toHaveBeenCalledWith(userId, input);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toEqual({
      success: true, message: 'Reading added successfully.', data: { reading },
    });
  });

  it('passes the date filter along and returns an empty list when there are no readings', async () => {
    readingService.getReadings.mockResolvedValue([]);
    const filter = { date: input.date };
    const res = await request(app).get('/readings').set('Cookie', cookie).query(filter).expect(200);
    expect(readingService.getReadings).toHaveBeenCalledWith(userId, filter);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toEqual({ success: true, data: { readings: [] } });
  });

  it('gets one reading by its URL id', async () => {
    readingService.getReadingById.mockResolvedValue(reading);
    const res = await request(app).get('/readings/' + id).set('Cookie', cookie).expect(200);
    expect(readingService.getReadingById).toHaveBeenCalledWith(userId, id);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toEqual({ success: true, data: { reading } });
  });

  it('passes only the submitted changes and returns the updated reading', async () => {
    const changes = { value: 125, updatedAt: '2024-02-29T12:00:00.000Z' };
    const updated = { ...reading, ...changes };
    readingService.updateReading.mockResolvedValue(updated);
    const res = await request(app).patch('/readings/' + id)
      .set('Cookie', cookie).send(changes).expect(200);
    expect(readingService.updateReading).toHaveBeenCalledWith(userId, id, changes);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toEqual({
      success: true, message: 'Reading updated successfully.', data: { reading: updated },
    });
  });

  it('returns the id of the deleted reading', async () => {
    readingService.deleteReading.mockResolvedValue({ id });
    const updatedAt = '2024-02-29T12:00:00.000Z';
    const res = await request(app).delete('/readings/' + id).query({ updatedAt }).set('Cookie', cookie).expect(200);
    expect(readingService.deleteReading).toHaveBeenCalledWith(userId, id, updatedAt);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toEqual({
      success: true, message: 'Reading deleted successfully.', data: { id },
    });
  });

  it('requires a session even if the request includes a user ID', async () => {
    const res = await request(app).get('/readings').query({ userId }).expect(401);
    expect(res.body.code).toBe('UNAUTHENTICATED');
    expect(readingService.getReadings).not.toHaveBeenCalled();
  });

  it('lets the error middleware send the service error to the client', async () => {
    const message = 'You already have an After lunch reading for this date.';
    readingService.createReading.mockRejectedValue(new ApiError('DUPLICATE_READING', message));
    const res = await request(app).post('/readings').set('Cookie', cookie).send(input).expect(409);
    expect(res.body).toEqual({ success: false, code: 'DUPLICATE_READING', message });
  });
});
