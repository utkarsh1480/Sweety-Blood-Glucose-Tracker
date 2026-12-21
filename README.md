# Sweety — Blood Glucose Tracker

Sweety helps patients log up to four glucose readings a day and see how their readings change over time. A patient can invite a doctor to view their reports. Once the doctor accepts, they get read-only access.

I built Sweety with React, Vite, Node.js, Express, Prisma and PostgreSQL.

Bonus Points Completed
- Pagination — Fetch readings one page at a time.
- Monthly Chart — Interactive glucose trend chart using Recharts.
- Docker — Run PostgreSQL, backend and frontend using Docker Compose.
- Frontend Tests — Reading form validation using React Testing Library.
- Doctor Role — Doctors can accept patient requests and view assigned patients’ reports.

## 1. Get the project

Clone the repository and open the project folder.

```bash
git clone https://github.com/utkarsh1480/Sweety-Blood-Glucose-Tracker.git
cd Sweety-Blood-Glucose-Tracker
```

This is the **project root**. It contains the `Backend` and `Frontend` folders.

For the quickest local setup, skip to [Run with Docker](#5-run-with-docker). To run the app yourself with Neon, follow steps 2–4.

## 2. Install dependencies

Install [Node.js 24](https://nodejs.org/en/download) with npm, then run these commands from the project root.

```bash
cd Backend
npm ci
cd ../Frontend
npm ci
cd ..
```

The backend install also generates the Prisma client.

## 3. Set up PostgreSQL with Neon

1. Create a project in [Neon](https://console.neon.tech/) and open **Connect**.
2. Copy the example settings into a new file. Skip this command if you already have `Backend/.env`.

   ```bash
   cp Backend/.env.example Backend/.env
   ```

3. Generate a private key for signing login sessions.

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

4. Open `Backend/.env` and fill in these values. Use the same Neon branch and database for both URLs.

   | Variable | What to enter |
   | --- | --- |
   | `DATABASE_URL` | Copy the Neon connection string with pooling on. Express uses this connection. |
   | `DIRECT_URL` | Turn pooling off and copy the direct connection string. Prisma uses it to set up the tables. |
   | `JWT_SECRET` | Paste the key you generated in step 3. |
   | `PORT` | Keep `3000`. |
   | `NODE_ENV` | Keep `development` for local use. |

5. Apply the database migrations and check the connection.

   ```bash
   cd Backend
   npm run db:setup
   ```

Keep `Backend/.env` private. The React app sends requests through `/api`, so it doesn't need database credentials.

## 4. Start the server and client

**Terminal 1 — Server**

Stay in `Backend` after step 3 and start Express.

```bash
npm start
```

Open the [health check](http://localhost:3000/health) to confirm the server is running.

**Terminal 2 — Client**

Open a second terminal in the project root and start React.

```bash
cd Frontend
npm run dev
```

Open [Sweety](http://localhost:5173) and create a patient account, or [add demo accounts](#7-add-demo-accounts).

## 5. Run with Docker

Install and open [Docker Desktop](https://www.docker.com/products/docker-desktop/), then run the commands below from the project root.
Choose one setup at a time. Stop any local servers using ports `3000` and `5173` first.

### Local PostgreSQL

This starts PostgreSQL, Express and React, creates the tables and adds a demo patient. You don't need a Neon account or an environment file.

```bash
docker compose up --build -d
```

Open [Sweety](http://localhost:5173). To stop the app and keep your local data, run `docker compose down`.

### Existing Neon database

Complete step 3 first. This setup uses `Backend/.env` and starts only Express and React. It doesn't copy your local data or add demo accounts automatically.

```bash
docker compose -f docker-compose.neon.yml up --build -d
```

Open [Sweety](http://localhost:5173). To stop it, run `docker compose -f docker-compose.neon.yml down`.

## 6. Run the tests

Start each example from the project root after installing dependencies.

**React tests** use React Testing Library and Vitest to check forms, navigation, doctor requests and reports.

```bash
cd Frontend
npm test
```

In `Frontend`, run `npm run test:watch` to rerun tests as you edit files. Press `Ctrl+C` to stop.

**Backend tests** check authentication, reading validation, reports and doctor access.

```bash
cd Backend
npm test
```

**Using local Docker?** Run both test suites inside the running containers.

```bash
docker compose exec frontend npm test
docker compose exec backend npm test
```

## 7. Add demo accounts

Run these commands from `Backend` after database setup. Use a development database and fictional readings only.

| Command | What it creates |
| --- | --- |
| `npm run seed` | A demo patient with sample readings. Sign in with `demo@example.com` and `Demo@123`. |
| `npm run seed:doctor` | Up to 15 demo doctors. On a fresh database, it also creates a patient with sample readings and connects them to Dr. Sharma. |

The scripts skip existing emails. The doctor seed prints new passwords **once**, so save them before closing the terminal.

To try the doctor view, sign in as `doctor@example.com` with the printed password. Go to **My Patients → View report** to see the readings for `patient@example.com`.

With local Docker, the demo patient is already set up. Run this from the project root to add the doctors.

```bash
docker compose exec backend npm run seed:doctor
```

## Notes

### Assumptions

- Sweety uses India time for dates. Patients can log one whole-number reading per slot, from 40 to 600 mg/dL.
- Month-to-date starts on the first day of the selected month. The monthly report covers the full previous month.
- A patient can connect with multiple doctors. Each doctor can view reports only after accepting that patient's request.

### What I'd improve with more time

- Add live chat or video calls so patients can discuss their readings directly with their doctor.
- Let patients withdraw a pending request or stop sharing reports with a doctor.
- Give each doctor and patient a unique profile code so people with the same name are easier to identify.
