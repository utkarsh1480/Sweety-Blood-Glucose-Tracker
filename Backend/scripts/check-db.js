import { prisma } from '../src/config/db.js';

try {
  // Check both tables through the app connection without fetching patient data.
  await prisma.$queryRaw`SELECT 1 FROM "User" LIMIT 0`;
  await prisma.$queryRaw`SELECT 1 FROM "Reading" LIMIT 0`;
  console.log('PostgreSQL connected. User and Reading tables are available.');
} catch (error) {
  console.error('Database check failed. Check DATABASE_URL and run npm run db:setup.', error.code ?? '');
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
