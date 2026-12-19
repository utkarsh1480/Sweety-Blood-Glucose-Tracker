# Sweety-Blood-Glucose-Tracker

## Backend database setup

Use Node.js 24 LTS. The Express source is JavaScript. Node runs the generated
Prisma client's TypeScript files directly, without a build step.

From the repository root, run `cd Backend` and `npm ci`. Installation generates
Prisma Client. If you do not have a `.env` yet, copy `.env.example` to `.env`.
Keep your existing `PORT` if it is already set.

In the Neon console, open **Connect** on your development branch. Select the same
database and role for both URLs. Copy each full PostgreSQL URL, including its TLS
options, into `.env`. Keep passwords and connection strings out of Git.

| Variable | What to use |
| --- | --- |
| `PORT` | Express port, default 3000 |
| `DATABASE_URL` | Pooling on. Express and the connection check use this URL. |
| `DIRECT_URL` | Pooling off. Prisma uses this URL for schema migrations. |

Run these commands in `Backend` after setting both URLs.

```sh
npm run db:setup
npm start
```

`db:setup` applies pending SQL migrations and checks that the app can access
both tables. Use `npm run db:check` to repeat the read-only check. The existing
`GET /health` route checks Express only. The server can serve that route before
a database URL is configured.

## Schema

A user can have one reading per date and slot. The four allowed slots and the
unique constraint together limit each user to four readings per date. The
measurement date is independent of the creation timestamp. PostgreSQL enforces
the 40–600 mg/dL range through a check in the initial SQL migration. Apply the
migration files with Prisma Migrate so that the check is included.

After changing `prisma/schema.prisma` on a development branch, run
`npx prisma migrate dev --name describe_change` and `npx prisma generate`.
Commit the schema and migration files together. The generated client is ignored.
