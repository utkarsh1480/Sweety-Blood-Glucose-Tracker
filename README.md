# Sweety — Blood Glucose Tracker

React + Vite, Express, Prisma and PostgreSQL. Record up to four readings per day, browse the Logbook and view daily, month-to-date and previous-month reports.

## Quick start with local PostgreSQL

Install [Docker Desktop](https://docs.docker.com/get-started/get-docker/) or Docker Engine with Compose v2. Start Docker, then run these commands from the repository root. The first build needs internet access. No Neon credentials or local Node installation are required.

```sh
docker compose up --build -d
docker compose ps
```

Open [Sweety](http://localhost:5173). Sign in with `demo@example.com` and `Demo@123` or register a new test account. The demo credentials are public. Use fictional data only.

The local stack starts PostgreSQL 17, waits until it accepts connections, applies the existing migrations, checks both tables and runs the demo seed. The seed skips an existing demo account. The frontend starts once the API passes its health check.

| Service | How to reach it |
| --- | --- |
| React and Vite | http://localhost:5173 |
| Express health check | http://localhost:3000/health |
| PostgreSQL | Internal Docker network only, at `db:5432` |

The app uses `/api` on the frontend origin. Vite forwards those requests to `http://backend:3000` inside Compose. Browser ports are bound to the local machine. The local database credentials in the Compose file are only for this private development stack.

### Stop, restart and keep data

```sh
docker compose down
docker compose up -d
```

The named `postgres_data` volume keeps local users and readings across restarts. Avoid `down -v` because it removes that volume. The local backend generates a new signing key on startup, so sign in again after a backend restart. Rebuild with `docker compose up --build -d` after source or dependency changes.

## Switch to an existing Neon database

Use one mode at a time. The local and Neon databases are independent. Switching modes never copies users or readings between them.

1. Stop the local stack with `docker compose down`.
2. Keep your existing `Backend/.env`. For a new setup, copy `Backend/.env.example` to `Backend/.env` and follow the [backend setup guide](Backend/README.md). Use a Neon development database with the Sweety schema already applied. Keep secrets out of Git.
3. Start the standalone Neon stack from the repository root.

```sh
docker compose -f docker-compose.neon.yml up --build -d
docker compose -f docker-compose.neon.yml ps
```

Only the backend reads `Backend/.env` at runtime. The Neon stack starts Express and Vite. It runs a connection check on startup, with no migrations or automatic seed. **Using the app in Neon mode writes to the configured Neon database.** Sign in with an account that exists there. The local demo login only works there if you created it separately.

To return to local PostgreSQL, stop the Neon stack first. Use the files separately. Combining them with multiple `-f` flags could mix their settings.

```sh
docker compose -f docker-compose.neon.yml down
docker compose up -d
```

Refresh the page and sign in again after switching. Both modes are for local development over HTTP.

## Run without Docker

Use Node.js 24. Follow [Backend setup](Backend/README.md) for environment variables, database setup and optional demo data. In two terminals from the repository root, run the following.

```sh
# Terminal 1
cd Backend
npm ci
npm start
```

```sh
# Terminal 2
cd Frontend
npm ci
npm run dev
```

Without a proxy override, Vite forwards requests to `http://localhost:3000`.

## Tests

With the local stack running, run the suites inside the containers.

```sh
docker compose exec backend npm test
docker compose exec frontend npm test
```

Alternatively, run `npm test` in each directory after installing dependencies. The frontend tests use React Testing Library with a mocked reading service. Run `npm run build` in `Frontend` to check the production build.

## Troubleshooting

- **Port already in use** — Stop the other development server or use the following command in macOS or Linux. It opens Sweety on [port 5174](http://localhost:5174) and Express on port 3001. Internal container addresses stay the same.

  ```sh
  SWEETY_WEB_PORT=5174 SWEETY_API_PORT=3001 docker compose up --build -d
  ```

- **Slow startup** — Inspect `docker compose logs --tail=50 db backend`. In Neon mode use `docker compose -f docker-compose.neon.yml logs --tail=50 backend`. Avoid sharing environment values or access tokens.
- **Database not ready** — Check the Docker engine, internet access for Neon, and that the selected database has the expected tables. The local setup applies migrations automatically.
