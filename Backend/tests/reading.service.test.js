import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../src/config/db.js';
import {
  createReading,
  getReadings,
  getReadingById,
  updateReading,
  deleteReading,
} from '../src/Services/reading.service.js';

vi.mock('../src/config/db.js', () => ({
  prisma: {
    reading: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn(),
      count: vi.fn(),
    },
  },
}));

const userId = randomUUID();
const id = randomUUID();
const input = { date: '2024-02-29', slot: 'AFTER_LUNCH', value: 110 };
const date = new Date('2024-02-29T00:00:00.000Z');
const updatedAt = '2024-02-29T12:00:00.000Z';
const row = { ...input, date, id, userId, updatedAt: new Date(updatedAt) };

afterEach(() => {
  vi.resetAllMocks();
  vi.useRealTimers();
});

describe('Adding readings', () => {
  it.each([40, 600])('allows the boundary value %i and returns a date without a time', async (value) => {
    prisma.reading.create.mockResolvedValue({ ...row, value });
    const result = await createReading(userId, { ...input, value });

    expect(prisma.reading.create).toHaveBeenCalledWith({
      data: { userId, date, slot: input.slot, value },
    });
    expect(result).toEqual({ ...input, id, value, updatedAt });
  });

  it.each([
    ['missing value', { value: undefined }],
    ['blank value', { value: ' ' }],
    ['null value', { value: null }],
    ['below 40', { value: 39 }],
    ['above 600', { value: 601 }],
    ['decimal', { value: 100.5 }],
    ['numeric string', { value: '100' }],
    ['unknown slot', { slot: 'NIGHT' }],
    ['impossible date', { date: '2025-02-29' }],
    ['timestamp', { date: '2024-02-29T12:00:00Z' }],
    ['user ID in the body', { userId: randomUUID() }],
  ])('rejects %s on create and edit', async (_, fields) => {
    const error = { code: 'VALIDATION_ERROR' };
    await expect(createReading(userId, { ...input, ...fields })).rejects.toMatchObject(error);
    await expect(updateReading(userId, id, { ...fields, updatedAt })).rejects.toMatchObject(error);
    expect(prisma.reading.create).not.toHaveBeenCalled();
    expect(prisma.reading.update).not.toHaveBeenCalled();
  });

  it('allows a new date only once it is midnight in India', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-02-28T18:29:59Z'));
    await expect(createReading(userId, input)).rejects.toThrow('Date cannot be in the future.');
    await expect(updateReading(userId, id, { updatedAt, date: input.date })).rejects.toThrow('Date cannot be in the future.');

    vi.setSystemTime(new Date('2024-02-28T18:30:00Z'));
    prisma.reading.create.mockResolvedValue(row);
    expect(await createReading(userId, input)).toEqual({ ...input, id, updatedAt });
  });

  it('explains the occupied slot when two requests try to save it', async () => {
    prisma.reading.create.mockRejectedValue({ code: 'P2002' });
    prisma.reading.count.mockResolvedValue(2);
    await expect(createReading(userId, input)).rejects.toMatchObject({
      code: 'DUPLICATE_READING',
      message: 'You already have an After lunch reading for this date.',
    });
    expect(prisma.reading.count).toHaveBeenCalledWith({ where: { userId, date } });
  });

  it('explains the daily limit when all four slots are taken', async () => {
    prisma.reading.create.mockRejectedValue({ code: 'P2002' });
    prisma.reading.count.mockResolvedValue(4);
    await expect(createReading(userId, input)).rejects.toMatchObject({ code: 'DAILY_LIMIT_REACHED' });
  });
});

describe('Reading pagination', () => {
  it.each([
    [{ page: '2', limit: '10' }, 10, 10],
    [{ page: '3' }, 40, 20],
    [{ limit: '100' }, 0, 100],
  ])('applies skip and take for %j', async (query, skip, take) => {
    prisma.reading.findMany.mockResolvedValue([row]);
    expect(await getReadings(userId, query)).toEqual([{ ...input, id, updatedAt }]);
    expect(prisma.reading.findMany).toHaveBeenCalledWith({
      where: { userId },
      orderBy: [{ date: 'desc' }, { slot: 'asc' }],
      skip,
      take,
    });
  });

  it('keeps the date filter and returns an empty page past the last reading', async () => {
    prisma.reading.findMany.mockResolvedValue([]);
    const query = { date: input.date, page: '5', limit: '1' };
    expect(await getReadings(userId, query)).toEqual([]);
    expect(prisma.reading.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId, date }, skip: 4, take: 1,
    }));
  });

  it.each([
    { page: '0' }, { page: '-1' }, { page: '1.5' }, { page: '2147483648' },
    { limit: '' }, { limit: '0' }, { limit: '101' }, { limit: 'abc' },
    { page: ['1', '2'] }, { limit: ['1', '3'] },
  ])('rejects invalid pagination %j before querying the database', async (query) => {
    await expect(getReadings(userId, query)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(prisma.reading.findMany).not.toHaveBeenCalled();
  });
});

describe('Reading history and ownership', () => {
  it('never lists readings without a verified user ID', async () => {
    await expect(getReadings(undefined)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    await expect(getReadings(userId, { userId: randomUUID() })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(prisma.reading.findMany).not.toHaveBeenCalled();
  });

  it('lists only this user’s readings in date and slot order', async () => {
    prisma.reading.findMany.mockResolvedValue([row]);
    expect(await getReadings(userId)).toEqual([{ ...input, id, updatedAt }]);
    expect(prisma.reading.findMany).toHaveBeenCalledWith({
      where: { userId },
      orderBy: [{ date: 'desc' }, { slot: 'asc' }],
    });
  });

  it('filters by date and returns an empty list when the day has no readings', async () => {
    prisma.reading.findMany.mockResolvedValue([]);
    expect(await getReadings(userId, { date: input.date })).toEqual([]);
    expect(prisma.reading.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId, date },
    }));
  });

  it('includes both IDs when looking up, changing or deleting a reading', async () => {
    prisma.reading.findUnique.mockResolvedValue(null);
    prisma.reading.update.mockRejectedValue({ code: 'P2025' });
    prisma.reading.deleteMany.mockResolvedValue({ count: 0 });

    const error = { code: 'READING_NOT_FOUND' };
    await expect(getReadingById(userId, id)).rejects.toMatchObject(error);
    await expect(updateReading(userId, id, { updatedAt, value: 120 })).rejects.toMatchObject(error);
    await expect(deleteReading(userId, id, updatedAt)).rejects.toMatchObject(error);

    const scopedQuery = expect.objectContaining({ where: { id, userId } });
    expect(prisma.reading.findUnique).toHaveBeenCalledWith(scopedQuery);
    const versioned = expect.objectContaining({ where: { id, userId, updatedAt: row.updatedAt } });
    expect(prisma.reading.update).toHaveBeenCalledWith(versioned);
    expect(prisma.reading.deleteMany).toHaveBeenCalledWith(versioned);
  });

  it('shows one reading and returns its ID after deletion', async () => {
    prisma.reading.findUnique.mockResolvedValue(row);
    prisma.reading.deleteMany.mockResolvedValue({ count: 1 });

    expect(await getReadingById(userId, id)).toEqual({ ...input, id, updatedAt });
    expect(await deleteReading(userId, id, updatedAt)).toEqual({ id });
  });

  it('rejects a malformed reading ID before querying the database', async () => {
    await expect(getReadingById(userId, 'invalid')).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(prisma.reading.findUnique).not.toHaveBeenCalled();
  });

  it('changes just the value without overwriting the original date or slot', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(row.updatedAt);
    const next = new Date(row.updatedAt.getTime() + 1);
    prisma.reading.update.mockResolvedValue({ ...row, value: 95, updatedAt: next });
    expect(await updateReading(userId, id, { updatedAt, value: 95 })).toEqual({
      ...input, id, value: 95, updatedAt: next.toISOString(),
    });
    expect(prisma.reading.update).toHaveBeenCalledWith({
      where: { id, userId, updatedAt: row.updatedAt }, data: { value: 95, updatedAt: next },
    });
  });

  it('requires at least one field when editing', async () => {
    await expect(updateReading(userId, id, { updatedAt })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(prisma.reading.update).not.toHaveBeenCalled();
  });

  it('excludes the edited reading when checking for a slot conflict', async () => {
    prisma.reading.update.mockRejectedValue({ code: 'P2002' });
    prisma.reading.findUnique.mockResolvedValue(row);
    prisma.reading.count.mockResolvedValue(3);

    await expect(updateReading(userId, id, { updatedAt, slot: 'AFTER_DINNER' })).rejects.toMatchObject({
      code: 'DUPLICATE_READING',
      message: 'You already have an After dinner reading for this date.',
    });
    expect(prisma.reading.count).toHaveBeenCalledWith({ where: { userId, date, id: { not: id } } });
  });
});

describe('Reading versions', () => {
  it.each([undefined, null, 'invalid', '2024-01-01'])('rejects unsafe writes with version %s', async version => {
    const error = { code: 'VALIDATION_ERROR' };
    await expect(updateReading(userId, id, { value: 97, updatedAt: version })).rejects.toMatchObject(error);
    await expect(deleteReading(userId, id, version)).rejects.toMatchObject(error);
    expect(prisma.reading.update).not.toHaveBeenCalled();
    expect(prisma.reading.deleteMany).not.toHaveBeenCalled();
  });

  it('rejects both stale edits and stale deletes of an existing reading', async () => {
    prisma.reading.update.mockRejectedValue({ code: 'P2025' });
    prisma.reading.deleteMany.mockResolvedValue({ count: 0 });
    prisma.reading.findUnique.mockResolvedValue({ ...row, updatedAt: new Date() });
    const error = { code: 'READING_CONFLICT' };
    await expect(updateReading(userId, id, { updatedAt, value: 97 })).rejects.toMatchObject(error);
    await expect(deleteReading(userId, id, updatedAt)).rejects.toMatchObject(error);
  });
});
