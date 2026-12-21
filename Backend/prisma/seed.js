import { prisma } from '../src/config/db.js';
import { hashPassword } from '../src/utils/password.js';
import { buildReadings } from './buildReadings.js';

const email = 'demo@example.com';

async function main() {
  const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existingUser) {
    console.log('Demo email already in use. No users or readings were changed.');
    return;
  }

  const readings = buildReadings();
  const passwordHash = await hashPassword('Demo@123');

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
