import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { validateUserId, validateReadingFilters } from '../Validator/reading.validation.js';

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

function getDateRanges(selectedDate) {
  const monthStart = new Date(selectedDate);
  monthStart.setUTCDate(1);

  const previousMonthEnd = new Date(monthStart);
  previousMonthEnd.setUTCDate(0);

  const previousMonthStart = new Date(previousMonthEnd);
  previousMonthStart.setUTCDate(1);

  return { monthStart, previousMonthStart, previousMonthEnd };
}

function calculateStats(readings) {
  const count = readings.length;
  if (count === 0) {
    return { count: 0, highest: null, lowest: null, average: null };
  }

  let highest = readings[0].value;
  let lowest = readings[0].value;
  let total = 0;

  for (const reading of readings) {
    highest = Math.max(highest, reading.value);
    lowest = Math.min(lowest, reading.value);
    total += reading.value;
  }

  const average = Math.round(total * 10 / count) / 10;
  return { count, highest, lowest, average };
}

export async function getReports(userId, query = {}) {
  validateUserId(userId);
  const { date } = validateReadingFilters(query);
  if (!date) {
    throw new ApiError('VALIDATION_ERROR', 'Please select a report date.');
  }

  const { monthStart, previousMonthStart, previousMonthEnd } = getDateRanges(date);

  const readings = await prisma.reading.findMany({
    where: {
      userId,
      date: { gte: previousMonthStart, lte: date },
    },
    select: { id: true, date: true, slot: true, value: true, updatedAt: true },
    orderBy: [{ date: 'asc' }, { slot: 'asc' }],
  });

  const daily = [];
  const monthToDate = [];
  const previousMonth = [];

  for (const reading of readings) {
    if (reading.date < monthStart) {
      previousMonth.push(reading);
    } else {
      monthToDate.push(reading);
    }
    if (reading.date.getTime() === date.getTime()) {
      daily.push({ id: reading.id, slot: reading.slot, value: reading.value, updatedAt: reading.updatedAt });
    }
  }

  return {
    daily: {
      date: formatDate(date),
      ...calculateStats(daily),
      readings: daily,
    },
    monthToDate: {
      startDate: formatDate(monthStart),
      endDate: formatDate(date),
      ...calculateStats(monthToDate),
    },
    previousMonth: {
      startDate: formatDate(previousMonthStart),
      endDate: formatDate(previousMonthEnd),
      ...calculateStats(previousMonth),
    },
  };
}
