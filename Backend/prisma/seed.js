import { prisma } from '../src/config/db.js';
import { hashPassword } from '../src/utils/password.js';
import { ReadingSlot } from '../generated/prisma/enums.ts';

const email = 'demo@example.com';
const slots = Object.values(ReadingSlot);

function buildReadings() {
  // Use the same calendar day as the reading validator, even on a UTC server.
  const today = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }));
  const start = new Date(today);
  start.setUTCMonth(start.getUTCMonth() - 1, 1);

  const readings = [];
  const date = new Date(today);
  let daysAgo = 0;
  let loggedDays = 0;

  while (date >= start) {
    // Fill three days out of every ten, starting with today.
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

async function main() {
  const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existingUser) {
    console.log('Demo email already in use. No users or readings were changed.');
    return;
  }

  const readings = buildReadings();
  const passwordHash = await hashPassword('Demo@123');

  // Prisma saves the new user and their readings together, or rolls back both.
  await prisma.user.create({
    data: {
      name: 'Demo User',
      email,
      passwordHash,
      readings: { create: readings },
    },
  });

  console.log(`Created ${email} with ${readings.length} sample readings.`);
}

main()
  .catch(error => {
    console.error('Seed failed. Check the database connection and migrations.', error.code ?? '');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
