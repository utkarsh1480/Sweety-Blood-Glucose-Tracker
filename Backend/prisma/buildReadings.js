import { ReadingSlot } from '../generated/prisma/enums.ts';

const slots = Object.values(ReadingSlot);

export function buildReadings() {
  const today = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }));
  const start = new Date(today);
  start.setUTCMonth(start.getUTCMonth() - 1, 1);

  const readings = [];
  const date = new Date(today);
  let daysAgo = 0;
  let loggedDays = 0;

  while (date >= start) {
    if ([0, 3, 7].includes(daysAgo % 10)) {
      const slotCount = [4, 2, 3, 1][loggedDays % 4];

      for (const slot of slots.slice(0, slotCount)) {
        const value = 80 + Math.floor(Math.random() * 101);
        readings.push({ date: new Date(date), slot, value });
      }
      loggedDays++;
    }

    date.setUTCDate(date.getUTCDate() - 1);
    daysAgo++;
  }

  return readings;
}
