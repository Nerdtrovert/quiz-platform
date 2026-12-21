# Qurio

**A real-time quiz platform for practice, classrooms, and live events.**

Qurio lets learners take self-paced quiz packs or join a host-led live quiz using
a short room code. Hosts can build quizzes from a reusable question bank, run
live sessions, and view results and leaderboards.

## What you can do

- **Practice:** Browse static quiz packs, including placement-prep questions.
- **Play live:** Join a room with a six-character code and compete on a
  real-time leaderboard.
- **Host:** Manage questions, create quizzes, and run live rooms from the admin
  dashboard.
- **Manage the platform:** Use the master admin dashboard to manage static
  quizzes and review platform activity.

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React, Vite |
| Backend | Node.js, Express, Socket.IO |
| Database | PostgreSQL |
| Authentication | JWT, bcrypt |

## Run locally

### Requirements

- Node.js 18 or newer
- PostgreSQL 14 or newer
- `psql` command-line client

### 1. Install dependencies

```bash
git clone <repository-url>
cd quiz-platform
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure the backend

Create the local environment file:

```bash
cp backend/.env.example backend/.env
```

Set these values in `backend/.env`:

| Variable | Required for | Description |
| --- | --- | --- |
| `DATABASE_URL` | Backend and database setup | PostgreSQL connection URL |
| `JWT_SECRET` | Backend | A long, random secret for signing auth tokens |
| `MASTER_ADMIN_EMAIL` | Master login | Email for the runtime-only master account |
| `MASTER_ADMIN_PASSWORD` | Master login | Password for the runtime-only master account |

The master admin credentials are read from the backend environment; they are
not stored in PostgreSQL. Regular admin accounts are stored in the database.

### 3. Create and seed the database

Export the database URL from the local environment file for the `psql` commands:

```bash
set -a
source backend/.env
set +a
```

Run these commands from the repository root against a **fresh PostgreSQL
database**:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/schema.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/seed.sql
```

`seed.sql` contains only the public preset quiz packs. It resets application
tables and excludes participant, response, room, score, and attempt history.
**Do not run it on a database with data you want to keep.**

Imported admin accounts and their custom question/quiz content are kept
separately in the local, gitignored `database/secret_seed.sql`. If you have this
private file and want that imported content, run it after the public seed:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/secret_seed.sql
```

The private seed contains admin emails and password hashes. Keep it out of Git
and only store/share it through a secure channel. It does not contain
participant or attempt history.

### 4. Start the app

Run the backend and frontend in separate terminals:

```bash
cd backend
npm run dev
```

```bash
cd frontend
npm run dev
```

Open [http://localhost:5174](http://localhost:5174). The Vite development
server proxies API and Socket.IO requests to the backend at
`http://localhost:5000`.

## How to use Qurio

### Take a practice quiz

Choose a quiz pack from the home page and complete the timed questions. Results
and quiz rankings are shown after an attempt.

### Host a live quiz

1. Register or sign in at `/admin/login`.
2. Add questions to your question bank and create a quiz.
3. Open **Start Live Room**, choose a quiz, and start the room.
4. Share the displayed room code. Players enter it on the home page and join
   with their names.
5. Start the quiz and follow the live scores and final leaderboard.

The master admin signs in using `MASTER_ADMIN_EMAIL` and
`MASTER_ADMIN_PASSWORD`, then opens `/admin/master`.

## Deploy

### Backend

For Render, set the backend root directory to `backend`, use `npm install` as
the build command and `npm start` as the start command. Configure:

- `DATABASE_URL`
- `JWT_SECRET`
- `MASTER_ADMIN_EMAIL`
- `MASTER_ADMIN_PASSWORD`

Also set `CORS_ORIGIN` to the frontend's origin. `ROOM_MAX_PARTICIPANTS` is
optional and defaults to `60`.

Render provides `PORT` for the HTTP server; it is not the PostgreSQL port. The
database host and port are part of `DATABASE_URL`.

For Aiven, add the CA PEM as a Render Secret File and set `DB_SSL_CA` to its
mounted file path (commonly `/etc/secrets/aiven-ca.pem`). The backend uses this
file to verify the database certificate. Set `DB_SSL_CA` to a path, not to the
PEM contents.

The backend health check is `GET /health`.

Live rooms are designed for one backend instance and up to 60 participants;
this is not a horizontally scaled or zero-downtime setup. Near-simultaneous
answers are coalesced briefly and persisted together in a PostgreSQL transaction
to reduce write round trips.

### Frontend

Build with `npm run build` and publish the `frontend/dist` directory. When the
frontend and backend use different origins, set `VITE_API_URL` at build time to
the backend API URL, including `/api` (for example,
`https://your-backend.example.com/api`).

## Useful commands

| Command | Purpose |
| --- | --- |
| `cd backend && npm run dev` | Run the API and Socket.IO server locally |
| `cd backend && npm test` | Run backend tests |
| `cd backend && npm run check` | Check required backend config and database connectivity |
| `cd frontend && npm run dev` | Run the Vite frontend locally |
| `cd frontend && npm run build` | Build the frontend for deployment |

## Project layout

```text
backend/       Express API, authentication, quiz logic, Socket.IO
frontend/      React application and admin/player pages
database/      PostgreSQL schema and consolidated seed
```
