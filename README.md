# 🧩 Quiz Platform

A full-stack web application for conducting online quizzes and exams. Built with React, Node.js/Express, Socket.io, and PostgreSQL.

---

## 📁 Project Structure

quiz-platform/
├── backend/
│ ├── config/
│ │ └── db.js # PostgreSQL connection pool
│ ├── controllers/
│ │ ├── authController.js # Login, register, profile
│ │ ├── quizController.js # CRUD for quizzes
│ │ ├── questionController.js # CRUD for questions
│ │ └── attemptController.js # Track responses, scores
│ ├── middleware/
│ │ └── auth.js # JWT verify, role guards
│ ├── models/ # (extend here for ORM later)
│ ├── routes/
│ │ ├── auth.js
│ │ ├── quizzes.js
│ │ ├── questions.js
│ │ └── attempts.js
│ ├── utils/
│ │ └── socket.js # Real-time quiz sessions
│ ├── schema.sql # DB schema (run once)
│ ├── server.js # Express entry point
│ ├── .env.example # Env variable template
│ └── package.json
│
├── frontend/
│ ├── public/
│ │ └── index.html
│ └── src/
│ ├── components/
│ │ ├── Navbar.jsx
│ │ ├── ProtectedRoute.jsx
│ │ └── QuizCard.jsx
│ ├── context/
│ │ └── AuthContext.jsx # Global auth state
│ ├── pages/
│ │ ├── Login.jsx
│ │ ├── Register.jsx
│ │ ├── Dashboard.jsx
│ │ ├── QuizPlay.jsx # Live quiz session
│ │ └── Results.jsx # Show scores
│ ├── utils/
│ │ └── api.js # Axios API calls
│ ├── App.jsx # Routes + providers
│ └── main.jsx
│
├── database/
│ └── schema.sql # PostgreSQL schema
│ └── seed.sql  
│
├── package.json # Root scripts (concurrently)
└── README.md

## ⚡ Quick Start

### Prerequisites

- Node.js (v16+)
- PostgreSQL 14+
- npm

### 1. Clone & Install

```bash
git clone <your-repo>
cd quiz-platform
cd backend && npm install
cd ../frontend && npm install
cd ..
```

### 2. Configure Environment

```bash
cd backend
cp .env.example .env
```

Set `DATABASE_URL`, `JWT_SECRET`, `MASTER_ADMIN_EMAIL`, and
`MASTER_ADMIN_PASSWORD` in `backend/.env`. The master login reads its email and
password from the backend environment; it is not a database row.

### 3. Set Up PostgreSQL Database

```bash
cd ..
psql "$DATABASE_URL" -f database/schema.sql
```

On a fresh PostgreSQL database, load the preset questions/quizzes and the
selected Aiven admins and quiz content with:

```bash
psql "$DATABASE_URL" -f database/master-seed.sql
```

This resets application tables and excludes participants, responses, rooms,
scores, and attempts. Run it only on a fresh database.

### 4. Run Development Servers

In separate terminals:

```bash
# Backend
cd backend
npm run dev
```
```bash
# Frontend
cd frontend
npm run dev
```

Backend → http://localhost:5000

Frontend → http://localhost:5174

🚀 Production / Hosting
Backend

Set PORT, JWT_SECRET, `DATABASE_URL`, `MASTER_ADMIN_EMAIL`, and
`MASTER_ADMIN_PASSWORD` for production. The master login credentials are
runtime environment variables, not values in the seed SQL. For Aiven, use its
PostgreSQL connection URL and configure `DB_SSL_CA` with the downloaded CA
certificate when certificate verification is enabled.

Optional: CORS_ORIGIN for frontend origin.

Run with npm start. Health check: GET /health.

Frontend

Set VITE_API_URL to backend API base URL including /api.

Build: npm run build. Serve dist/ with static host or backend.

Configure SPA fallback (Netlify/Vercel handle automatically).

Database

Use `database/schema.sql` to create the schema on PostgreSQL.
```

### Fresh PostgreSQL setup

Set the required backend variables `DATABASE_URL` and `JWT_SECRET`. To use the
master login, also set `MASTER_ADMIN_EMAIL` and `MASTER_ADMIN_PASSWORD` in the
backend environment; these credentials are not stored in PostgreSQL. For Aiven,
use its PostgreSQL connection URL; `DB_SSL_CA` is optional when certificate
verification is configured. `PORT`, `ROOM_MAX_PARTICIPANTS`, and `CORS_ORIGIN`
are optional.

On a new PostgreSQL database, run:

```bash
psql "$DATABASE_URL" -f database/schema.sql
psql "$DATABASE_URL" -f database/master-seed.sql
```

The master seed loads the preset quizzes and the selected admin/quiz content
from the backup. It resets app tables and intentionally omits participants,
responses, rooms, scores, and attempts, so run it only on a fresh database.

## One-off live event checklist

This application supports a single live room of 55–60 players on a
single backend instance. The live room is designed to recover from a brief
process restart, but it is not zero-downtime or multi-instance infrastructure.
Set `ROOM_MAX_PARTICIPANTS` on Render to a value from `55` through `60` (the
default is `60`); invalid values fall back to `60`.

1. **Use PostgreSQL storage.** The backend uses `pg` and the PostgreSQL schema
   in `database/schema.sql`. Configure Render's `DATABASE_URL` with the Aiven
   PostgreSQL connection URL.
2. **Before the event**, run `npm run check` from `backend` against the
   production database, then verify `GET /health` from the deployed URL.
3. **Warm the Render service** by opening `/health` and the frontend shortly
   before participants join. Keep the host dashboard and the deployed health
   endpoint open during the event.
4. **Rehearse with 55–60 clients**: join the same room, start the quiz, submit
   answers, disconnect several clients, reconnect them, and confirm the final
   leaderboard and response counts in the database.
5. **Export or snapshot the database** before creating the event room. Do not
   rely on Render's local filesystem for event data.
6. **If the service restarts**, wait for `/health` to return `200`, reload the
   host page, and have participants reload the room page. The room and answer
   records are restored from PostgreSQL; an answer submitted during the outage may
   need to be submitted again.

Free Render services may sleep, restart, or exhaust monthly usage, and free
database services have no production availability guarantee. Check provider
usage and service logs immediately before the event; do not schedule the event
if the database is near its storage or connection limit.
