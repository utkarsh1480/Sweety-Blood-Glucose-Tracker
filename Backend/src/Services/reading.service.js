import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import {
  validateUserId,
  validateReadingId,
  validateReading,
  validateReadingChanges,
  validateReadingVersion,
  validateReadingList,
} from '../Validator/reading.validation.js';

function formatReading(reading) {
  return {
    id: reading.id,
    date: reading.date.toISOString().slice(0, 10),
    slot: reading.slot,
    value: reading.value,
    updatedAt: reading.updatedAt.toISOString(),
  };
}

function readingNotFound() {
  return new ApiError('READING_NOT_FOUND', 'Reading not found.');
}

async function findReading(userId, readingId) {
  const reading = await prisma.reading.findUnique({
    where: { id: readingId, userId },
  });

  if (!reading) throw readingNotFound();
  return reading;
}

async function handleSlotConflict(userId, date, slot, readingId) {
  const filter = { userId, date };

  if (readingId) {
    filter.id = { not: readingId };
  }

  const count = await prisma.reading.count({ where: filter });
  if (count >= 4) {
    throw new ApiError('DAILY_LIMIT_REACHED', 'You can add only 4 readings per day.');
  }

  const slotNames = {
    MORNING_FASTING: 'a Morning (fasting)',
    AFTER_BREAKFAST: 'an After breakfast',
    AFTER_LUNCH: 'an After lunch',
    AFTER_DINNER: 'an After dinner',
  };

  throw new ApiError(
    'DUPLICATE_READING',
    `You already have ${slotNames[slot]} reading for this date.`,
  );
}

export async function createReading(userId, input) {
  validateUserId(userId);
  const { date, slot, value } = validateReading(input);

  try {
    const reading = await prisma.reading.create({
      data: { userId, date, slot, value },
    });
    return formatReading(reading);
  } catch (error) {
    if (error.code === 'P2002') {
      await handleSlotConflict(userId, date, slot);
    }
    if (error.code === 'P2003') {
      throw new ApiError('USER_NOT_FOUND', 'Please sign in again.');
    }
    throw error;
  }
}

export async function getReadings(userId, query = {}) {
  validateUserId(userId);
  const { date, page, limit } = validateReadingList(query);

  const filter = { userId };
  if (date) filter.date = date;

  const options = {
    where: filter,
    orderBy: [{ date: 'desc' }, { slot: 'asc' }],
  };

  // Without pagination, the dashboard and reports need the full history.
  if (page !== undefined || limit !== undefined) {
    const currentPage = page ?? 1;
    const pageSize = limit ?? 20;

    options.skip = (currentPage - 1) * pageSize;
    options.take = pageSize;
  }

  const readings = await prisma.reading.findMany(options);
  return readings.map(formatReading);
}

export async function getReadingById(userId, readingId) {
  validateUserId(userId);
  validateReadingId(readingId);

  const reading = await findReading(userId, readingId);
  return formatReading(reading);
}

// A failed version check can also mean the row was deleted or belongs to someone else.
async function explainFailedWrite(userId, readingId) {
  await findReading(userId, readingId);
  throw new ApiError('READING_CONFLICT', 'This reading changed elsewhere. Review the latest reading and try again.');
}

export async function updateReading(userId, readingId, input) {
  validateUserId(userId);
  validateReadingId(readingId);
  const { updatedAt, ...changes } = validateReadingChanges(input);

  // Always advance the version, even for two updates in the same millisecond.
  const nextVersion = new Date(Math.max(Date.now(), updatedAt.getTime() + 1));

  try {
    const updatedReading = await prisma.reading.update({
      where: { id: readingId, userId, updatedAt },
      data: { ...changes, updatedAt: nextVersion },
    });
    return formatReading(updatedReading);
  } catch (error) {
    if (error.code === 'P2025') return explainFailedWrite(userId, readingId);

    if (error.code === 'P2002') {
      // The patient may have changed only the date or only the slot.
      const original = await findReading(userId, readingId);
      const date = changes.date ?? original.date;
      const slot = changes.slot ?? original.slot;
      await handleSlotConflict(userId, date, slot, readingId);
    }
    throw error;
  }
}

export async function deleteReading(userId, readingId, version) {
  validateUserId(userId);
  validateReadingId(readingId);
  const updatedAt = validateReadingVersion(version);

  // The unique ID limits this conditional delete to at most one reading.
  const result = await prisma.reading.deleteMany({
    where: { id: readingId, userId, updatedAt },
  });
  if (result.count === 0) return explainFailedWrite(userId, readingId);
  return { id: readingId };
}
