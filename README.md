# Lmsclg — Yencode LMS (Yencode Medical College)

```
Lmsclg/
├── frontend/   React 19 + Vite + Tailwind CSS 4   (Admin, Faculty and Student portals)
└── backend/    Express + MongoDB (Mongoose) API   (JWT sign-in, role permissions, seed data)
```

## Quick start (Windows / macOS / Linux)

**Requirements:** Node.js 20+, and MongoDB 6+ running locally (or a MongoDB Atlas URI).

```bash
# 1. Backend
cd backend
npm install
# edit .env if needed (MONGODB_URI, JWT_SECRET)
npm run dev            # http://localhost:5000/api  — seeds demo data on first start

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev            # http://localhost:5173
```

Open http://localhost:5173 and sign in:

| Role | Email | Password |
|---|---|---|
| Super Admin | admin@yencode.edu | Admin@123 |
| Faculty | faculty@yencode.edu | Faculty@123 |
| Student | student@yencode.edu | Student@123 |
| Principal | principal@yencode.edu | Principal@123 |
| HOD (Pediatrics) | hod@yencode.edu | Hod@123 |

Other faculty: their email + `Faculty@123`. Other students: email, student ID or roll number + `Student@123`.

**No MongoDB yet?** Set `DB_DRIVER=memory` in `backend/.env` to run the API with an in-memory database (data resets when the server restarts).
**Docker:** `docker compose up` starts MongoDB and the API; then run the frontend as above.
**Frontend only:** empty `VITE_API_BASE_URL` in `frontend/.env` runs the stand-alone demo with data kept in the browser.

## How it fits together

1. `POST /api/auth/login` checks the bcrypt password hash and returns a JWT.
2. `GET /api/bootstrap` returns the data the signed-in role may see (students only get their own records; passwords are never sent).
3. The React services apply each change on screen, then send it to `POST /api/sync`. The server authorizes **every document** against the role's permissions and ownership rules (e.g. students cannot edit attendance or results; faculty cannot publish results or approve their own leave) before writing to MongoDB. Refused changes show an error and the data is reloaded.
4. Data refreshes every 45 seconds and when the window regains focus, so other users' changes appear.

## API reference

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/public/info` | Institution name and counts for the sign-in page |
| POST | `/api/auth/login` | `{ identifier, password }` → `{ token, user, home }` |
| GET | `/api/auth/me` | Current user and permissions |
| POST | `/api/auth/change-password` | `{ current, next }` |
| POST | `/api/auth/forgot-password` | `{ identifier }` (email sending to be added) |
| GET | `/api/bootstrap` | Role-scoped data for the web app |
| POST | `/api/sync` | `{ collection, upserts, deletes }` or `{ key, value }` |
| GET/POST | `/api/data/:collection` | List (filters via query string, `limit`, `skip`) / create |
| GET/PUT/PATCH/DELETE | `/api/data/:collection/:id` | Read / replace / merge / delete one document |
| POST | `/api/leaves/:id/decision` | `{ status: Approved\|Rejected\|Info Requested, remark }` |
| POST | `/api/attendance/mark` | `{ occurrence, marks }` |
| POST | `/api/exams/:id/publish` | `{ publish: true\|false }` |
| GET | `/api/reports`, `/api/reports/:id` | Server-side reports (JSON) |
| POST | `/api/admin/reset-demo` | Super Admin: reload demo data (disable with `ALLOW_DEMO_RESET=false`) |

All routes except health, public info and login need `Authorization: Bearer <token>`.

Collections: users, students, faculty, departments, batches, subjects, timetable, attendance, leaves, exams, results, assignments, submissions, courses, chapters, topics, materials, feeStructures, payments, announcements, notifications, conversations, activity, correctionRequests, roles. Settings, permissions, timetable overrides, learning progress and session logs are stored in the `kv` collection.

## Backend structure

```
backend/src/
  server.js            start-up (connect DB, auto-seed, listen)
  app.js               express app: helmet, cors, json, routes, errors
  config/env.js        environment variables
  db/                  repository with two drivers: mongoDriver (Mongoose) and memoryDriver
  middleware/          auth (JWT), requirePermission, error handling
  routes/              auth, sync, data (generic REST), domain (leave decision, attendance, publish, reports)
  services/            access (server-side authorization), bootstrap (role-scoped data), passwords, reports
  seed/                demo data generator (shared with the frontend) + seed()
  scripts/seed.js      npm run seed
```

## Before going live

* Set a long random `JWT_SECRET`, `NODE_ENV=production`, `ALLOW_DEMO_RESET=false`, `AUTO_SEED=false`, and change all demo passwords (or remove demo users).
* Serve both apps over HTTPS; set `CLIENT_ORIGIN` to your real frontend URL.
* Uploaded files (photos, documents, learning materials) are stored as names or small thumbnails — add cloud storage (S3, Azure Blob…) for real files. Large photo galleries can exceed MongoDB's 16 MB document limit in `sessionLogs`.
* QR attendance codes are generated in the browser — verify signed, expiring tokens on the server before relying on them.
* Password reset emails and a payment gateway are not implemented (fees are recorded manually).
* Back up MongoDB regularly.

## Deploying

* **API:** `cd backend && npm ci && npm start` behind Nginx/PM2, or the provided `docker-compose.yml`.
* **Web app:** set `VITE_API_BASE_URL=https://api.your-domain` in `frontend/.env`, run `npm run build`, and serve `frontend/dist/` (static files). Nginx: `location / { try_files $uri /index.html; }`.
