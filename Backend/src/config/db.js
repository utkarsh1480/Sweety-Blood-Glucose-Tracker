import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';

const connectionString = process.env.DATABASE_URL;
if (!connectionString?.trim()) {
  throw new Error('Set DATABASE_URL in Backend/.env before connecting to PostgreSQL.');
}

// All requests in this Node process share one Prisma client and connection pool.
const adapter = new PrismaPg({ connectionString, connectionTimeoutMillis: 10000 });
export const prisma = new PrismaClient({ adapter });
