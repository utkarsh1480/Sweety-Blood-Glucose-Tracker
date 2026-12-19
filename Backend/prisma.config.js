import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // The CLI applies migrations over a direct connection to PostgreSQL.
  datasource: { url: process.env.DIRECT_URL },
});
