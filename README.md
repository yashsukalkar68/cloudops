# CloudOps – Cloud Incident & Service Management System

A MERN application for reporting, assigning, tracking and resolving IT incidents
(applications, servers, networks and databases).

**Stack:** React (Vite) · Express · MongoDB + Mongoose · Axios · JWT + bcrypt

## Roles

| Action | Employee | Engineer | Admin |
|---|---|---|---|
| Register / log in | register + login | login | login |
| Create incident | yes | no | no |
| View incidents | own | assigned to them | all |
| Comment | on own | on assigned | on any |
| Investigation / resolution notes | no | assigned | any |
| Change status | no | assigned (Open → In Progress → Resolved) | any |
| Change priority, assign, delete | no | no | yes |
| View users, change roles | no | no | yes |

Public registration always creates an **employee**. The first admin is created with a seed script, and the admin promotes engineers on the Manage > Users tab.

## Installation

Requirements: Node.js 20+, and MongoDB (local, or a free MongoDB Atlas cluster).

```bash
# 1. Backend
cd server
npm install
cp .env.example .env        # then edit .env (see below)
npm run seed:admin          # creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD
npm run dev                 # API on http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
cp .env.example .env
npm run dev                 # app on http://localhost:5173
```

Generate a JWT secret for `server/.env`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

| Variable (server/.env) | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign tokens. Keep private |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `CLIENT_URL` | Frontend origin allowed by CORS |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used only by the seed script |

Frontend: `VITE_API_URL` (default `http://localhost:5000/api`).

## Verify it works

1. `http://localhost:5000/api/health` returns `{"status":"ok"}`.
2. With the API running, run the automated API check from `server/`:
   ```bash
   npm run test:smoke
   ```
   It creates its own test users, exercises auth, ownership, assignment, status rules, search and deletion, and prints PASS/FAIL per check (48 checks).
3. Open the app and try the workflow by hand: register, report an incident, log in as admin and assign it, promote a user to engineer, log in as the engineer and resolve it.

## Architecture

```
React (Vite) -> Axios (JWT in Authorization header) -> Express -> Mongoose -> MongoDB
```

```
server/
  config/db.js            MongoDB connection
  models/                 User.js, Incident.js (comments and history embedded)
  controllers/            auth, incident, user logic
  routes/                 URLs + validation rules + role checks
  middleware/             authMiddleware (JWT), roleMiddleware, validate, errorHandler
  utils/                  constants, generateToken
  seed/createAdmin.js     first admin
  tests/smoke.js          end-to-end API check
client/src/
  api/                    Axios instance (adds token, handles 401) + API functions
  context/AuthContext     logged-in user and session restore
  hooks/useIncidentList   loading, filtering and debounced search
  components/             reusable UI (badges, table, filters, comments, timeline, form field)
  pages/                  Login, Register, CreateIncident, IncidentList,
                          IncidentDetails, EngineerWorkspace, AdminPanel
```

**Security design**
- Passwords hashed with bcrypt (cost 10), never returned by queries.
- JWT verified on every private request; the user and role are re-read from the database each time.
- Ownership/assignment is enforced in one function (`canAccess`) in the incident controller, so an employee cannot open another employee's incident by guessing an ID.
- Query filters accept plain strings only and search text is regex-escaped, blocking operator injection.
- Request bodies validated with express-validator; Mongoose schemas validate again; one error handler turns invalid IDs, duplicates and JWT errors into clear messages.

## API summary

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | public |
| GET | `/api/auth/me` | logged in |
| POST | `/api/incidents` | employee |
| GET | `/api/incidents?status=&priority=&category=&search=` | role-filtered |
| GET | `/api/incidents/:id` | owner / assignee / admin |
| PATCH | `/api/incidents/:id/status` | assigned engineer, admin |
| PATCH | `/api/incidents/:id/priority`, `/assign` | admin |
| POST | `/api/incidents/:id/comments` | owner / assignee / admin |
| DELETE | `/api/incidents/:id` | admin |
| GET | `/api/users`, `/api/users/engineers` | admin |
| PATCH | `/api/users/:id/role` | admin |

Status rules: engineers can move Open → In Progress → Resolved only; a resolution note is required before Resolved; only admins can close, reopen or set any status.

## Screenshots

Add your own screenshots to a `docs/` folder and link them here after running the app:

- Login and registration
- Employee: report incident, incident list
- Incident details with comments and activity timeline
- Engineer workspace
- Admin: manage incidents, users

## Known limitations

- The JWT is stored in `localStorage`, which is simple but readable by any script injected into the page. A production app would use httpOnly cookies.
- No rate limiting, password reset, email notifications or refresh tokens.
- Comments and history are embedded in the incident document, which suits this scale but not very large histories.
- No pagination on incident lists.
- Automated tests cover the API only (`npm run test:smoke`); the UI was checked with a scratch browser-simulation test that is not included.
- Deleting an incident is permanent.

## Code0 development activities

Document 3–5 real moments from your own work. Do not copy this template text; write what actually happened.

| # | What I was trying to do | What I asked Code0 | What it produced | What I checked or changed |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
