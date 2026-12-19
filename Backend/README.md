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
| `NODE_ENV` | Use `development` locally and `production` for secure cookies over HTTPS. |
| `DATABASE_URL` | Pooling on. Express and the connection check use this URL. |
| `DIRECT_URL` | Pooling off. Prisma uses this URL for schema migrations. |
| `JWT_SECRET` | A private random key for signing and verifying login tokens. |

Run these commands in `Backend` after setting both URLs.

```sh
npm run db:setup
npm start
```

`db:setup` applies pending SQL migrations and checks that the app can access
both tables. Use `npm run db:check` to repeat the read-only check. The existing
`GET /health` route checks Express only. Configure the database before starting
the server because the auth routes import Prisma at startup.

## Schema

A user can have one reading per date and slot. The four allowed slots and the
unique constraint together limit each user to four readings per date. The
measurement date is independent of the creation timestamp. PostgreSQL enforces
the 40–600 mg/dL range through a check in the initial SQL migration. Apply the
migration files with Prisma Migrate so that the check is included.

After changing `prisma/schema.prisma` on a development branch, run
`npx prisma migrate dev --name describe_change` and `npx prisma generate`.
Commit the schema and migration files together. The generated client is ignored.

## Authentication service

For a fresh installation, generate a secret once with `openssl rand -hex 32`
and save it as `JWT_SECRET` in `Backend/.env`. Use a separate key for each
environment. Changing a key invalidates tokens signed with the previous key.

The functions in `src/Services/auth.service.js` work independently of Express.

- `registerUser({ name, email, password })` trims names, normalizes email addresses
  and returns the public profile. Registration does not log the user in.
- `loginUser({ email, password })` returns `{ user, token }`. The signed token
  expires after one hour. Only the user ID is included as account data.
- `getCurrentUser(userId)` returns the public profile for the ID obtained from
  `verifyToken(token)` in `src/utils/token.js`.

Signup and login both trim and lowercase email addresses before validation.
The maximum email length is 255 characters. Passwords need at least eight
characters and must fit in 72 UTF-8 bytes. Ordinary spaces count exactly as
entered. Whitespace-only passwords, tabs and line breaks are rejected.
Passwords are hashed with bcrypt at cost 12. Public profiles contain only
`id`, `name`, `email` and `createdAt`.

## Authentication controllers

`src/Controller/auth.controller.js` exports `register`, `login`, `logout` and
`getMe`. Login sets the one-hour `sweety_session` cookie with `HttpOnly` and
`SameSite=Strict`. In production it also sets `Secure`. Serve the frontend and
API on the same site. Logout clears this browser cookie. An existing copy of
a token stays valid until it expires.

| Method | Endpoint | Successful response |
| --- | --- | --- |
| POST | `/api/auth/register` | 201 with the public profile |
| POST | `/api/auth/login` | 200 with the public profile and a session cookie |
| GET | `/api/auth/getMe` or `/api/auth/me` | 200 with the signed-in user's profile |
| POST | `/api/auth/logout` | 200 and an expired cookie |

Both profile paths use the ID from the verified cookie. Error responses
contain `success: false`, a stable `code` and a user-facing `message`.
Invalid input returns 400, bad credentials or invalid sessions return 401,
duplicate emails return 409, and oversized requests return 413.

Run `npm test` in `Backend` to run the service, controller and mounted API tests.
The API tests use the real Express router and cookie middleware with a mocked
Prisma client and temporary signing keys. No Neon credentials are needed.
