import 'dotenv/config';
import app from './index.js';

const PORT = process.env.PORT || 3000;

if (process.env.DATABASE_URL) {
  const { prisma } = await import('./src/config/db.js');
  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log('Connected to PostgreSQL.');
  } catch (error) {
    console.error('PostgreSQL connection failed. Check DATABASE_URL.', error.code ?? '');
    await prisma.$disconnect();
    process.exit(1);
  }
} else {
  console.warn('DATABASE_URL is missing. Only the server health check is available.');
}

app.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`);
});
