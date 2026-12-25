# OpsTrack

An incident tracker for DevOps teams. Engineers report incidents, admins assign them, and everyone follows each incident through a fixed status flow with an automatic timeline of who changed what and when.

## Features

- **Authentication:** JWT login with two roles, `admin` and `engineer`. Public registration always creates an engineer; the admin account comes from a seed script.
- **Incidents:** title, description, severity (1 low to 4 critical), affected service, assignee and status.
- **Status flow:** `open → investigating → resolved`, and a resolved incident can only be reopened to `open`. Every other change, including the same status, is rejected with `409 Conflict`. Admins follow the same flow.
- **Permissions, enforced on the server:**
  - Admin: create, edit, assign, delete, and change the status of any incident.
  - Engineer: create incidents, view all incidents, and change the status of incidents assigned to them.
- **Timeline:** every incident records its creation and each status or assignee change, with the user and the time.
- **Incident list:** search across title, description and service; filters for status, severity and assignee ("me" or "unassigned"); pagination. Filters are kept in the URL. The API can also filter by exact service name.
- **Dashboard:** open incidents (open + investigating) by severity, status counts, and average resolution time.
- **Error handling:** validation with zod, one JSON error shape for every error, and correct HTTP status codes. Concurrent edits to the same incident return `409` instead of overwriting each other.

## Tech Stack

| Part | Technologies |
|---|---|
| Server | Node.js (20+), Express 5, MongoDB with Mongoose 9, JSON Web Tokens, bcryptjs, zod |
| Client | React 19, React Router 7, Vite 8, plain CSS |
| Tests | Jest 29, Supertest |
| Database | MongoDB Atlas |

## Architecture

The server is a REST API under `/api`. Each request passes through the route, then middleware (JWT check, role check, zod validation), then the controller. Status rules live in one service file. Every error goes to one central error handler that sends `{ "error": { "message", "details" } }`. The Express app is exported separately from the server start, so the tests can import it without opening a port.

The client is a single-page React app. In development, Vite forwards `/api` requests to the server on port 5000. The server enforces every rule; the client only hides actions a user is not allowed to take.

```
OpsTrack/
├── server/
│   ├── src/
│   │   ├── app.js                 Express app (exported for tests)
│   │   ├── server.js              Connects to MongoDB and starts the server
│   │   ├── config/db.js           Mongoose connection
│   │   ├── models/                User, Incident (with embedded timeline)
│   │   ├── validators/            zod schemas for auth and incidents
│   │   ├── middleware/            auth (JWT), role, validate, errorHandler
│   │   ├── controllers/           auth, incident, user, dashboard
│   │   ├── routes/                auth, incident, user, dashboard
│   │   ├── services/              incidentService.js: status transition rules
│   │   ├── utils/                 AppError, escapeRegex, token
│   │   └── seeds/seed.js          Creates the admin account
│   ├── tests/                     Jest + Supertest tests
│   └── .env.example
├── client/
│   ├── src/
│   │   ├── api/client.js          fetch wrapper: token, JSON, errors
│   │   ├── context/AuthContext.jsx
│   │   ├── components/            Layout, ProtectedRoute, IncidentForm, Timeline, Filters, …
│   │   ├── pages/                 Login, Register, Incidents, IncidentDetail, NewIncident, Dashboard
│   │   └── hooks/useUsers.js
│   ├── vite.config.js
│   └── .env.example
└── docs/screenshots/
```

## Setup and Installation

### Prerequisites

- Node.js 20 or later
- A MongoDB database, for example a free MongoDB Atlas cluster, with a database user and your IP address allowed under Network Access

### Clone and install

```bash
git clone https://github.com/LuvSharma05/OpsTrack.git
cd OpsTrack
cd server && npm install
cd ../client && npm install
```

### Environment variables

Copy `server/.env.example` to `server/.env` and fill in the values. Never commit `.env`.

| Variable | Purpose |
|---|---|
| `PORT` | Port for the API (default `5000`) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `1d` (default `1d`) |
| `CLIENT_URL` | Origin allowed by CORS (default `http://localhost:5173`) |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created by the seed script |
| `MONGO_URI_TEST` | Optional: separate cluster for the tests (defaults to `MONGO_URI`) |

The client needs no `.env` in development. When the API is hosted elsewhere, copy `client/.env.example` to `client/.env` and set `VITE_API_URL`.

## Running the App

```bash
# 1. Create the admin account (safe to run again: an existing account is left alone)
cd server
npm run seed

# 2. Start the API on http://localhost:5000 (restarts on file changes)
npm run dev

# 3. In a second terminal, start the client on http://localhost:5173
cd client
npm run dev
```

Open http://localhost:5173, log in with the admin account from `.env`, or register an engineer account.

### Tests

```bash
cd server
npm test
```

The tests connect to a separate database named `opstrack_test` on the same cluster (Mongoose's `dbName` option forces it, so your real data is never touched). They empty it before and after each test file. They cover the status rules, authentication, every incident route, and the dashboard.

## API Endpoints

All routes except register, login and health need an `Authorization: Bearer <token>` header.

| Method | Route | Role | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/register` | Public | Create an engineer account; returns a token |
| POST | `/api/auth/login` | Public | Log in; returns a token |
| GET | `/api/auth/me` | Any logged-in user | Current user |
| GET | `/api/incidents` | Any logged-in user | List incidents. Query: `page`, `limit` (max 100), `search`, `status`, `severity`, `service`, `assignee` (`me`, `unassigned` or a user id) |
| POST | `/api/incidents` | Any logged-in user | Create an incident (starts `open`); only admins may set `assignee` |
| GET | `/api/incidents/:id` | Any logged-in user | One incident with its timeline |
| PATCH | `/api/incidents/:id` | Admin | Edit title, description, severity or affected service |
| PATCH | `/api/incidents/:id/status` | Admin or assigned engineer | Change status, following the status flow |
| PATCH | `/api/incidents/:id/assign` | Admin | Assign to a user, or unassign with `null` |
| DELETE | `/api/incidents/:id` | Admin | Delete an incident |
| GET | `/api/users` | Admin | List users for assignment. Query: `role` |
| GET | `/api/dashboard` | Any logged-in user | Open counts by severity, status counts, average resolution time |

## Screenshots

| | |
|---|---|
| ![Login page](docs/screenshots/login.png) | ![Incident list with filters and pagination](docs/screenshots/incidents.png) |
| ![Incident detail with timeline](docs/screenshots/incident-detail.png) | ![Dashboard](docs/screenshots/dashboard.png) |

## AI Development Experience (Code0)

I used the Code0 VS Code extension with a free OpenRouter model.

### 1. Planning

**What I asked:** A plan for the data models, status rules, API endpoints, folder structure and build order.

**How Code0 helped:** Drafted the plan and revised it after my review.

**What I verified:** Removed the unusable admin seed API in favour of a seed script, and stopped the general edit route from changing status or assignee.

**Outcome:** A corrected plan that guided the build.

![Planning](docs/screenshots/01-planning.png)
![Plan corrections](docs/screenshots/01b-planning-fixes.png)

### 2. Testing

**What I asked:** Jest and Supertest tests for authentication, permissions, validation and status transitions, without touching real data.

**How Code0 helped:** Generated the test files for the API.

**What I verified:** Reviewed the tests, checked that they use a separate `opstrack_test` database, and ran `npm test` myself.

**Outcome:** All 56 tests passed.

![Testing prompt](docs/screenshots/02-testing.png)
![Test results](docs/screenshots/02b-test-results.png)


### 3. Debugging

**What I asked:** Help with setting up a safe test database for the Jest tests.

**How Code0 helped:** It spotted that my test database setting used `opstrack` instead of `opstrack_test` and corrected it.

**What I verified:** Checked the database name and ran `npm test` again.

**Outcome:** The tests ran against the separate test database, keeping app data safe from test cleanup.

![Debugging](docs/screenshots/03-debugging.png)




## Other AI Tools

Claude Code
