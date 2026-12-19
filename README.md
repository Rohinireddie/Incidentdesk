# IncidentDesk

A full-stack **MERN** application for engineering teams to report, triage and resolve production incidents. Built as the Frigga Cloud Labs Software Developer Intern assessment.

> Cloud and DevOps teams lose time when incidents live in chat threads. IncidentDesk gives them one place to log an incident, set its severity, assign an owner, move it through a status workflow, and keep a timeline of everything that happened.

## Features

- **Authentication** - register / log in with JWT, bcrypt-hashed passwords, protected routes on both API and UI.
- **Incident management** - create, view, edit and delete incidents (title, service, severity, description, assignee).
- **Status workflow** - `open → investigating → resolved`, with reopen. Invalid transitions are rejected by the API.
- **Timeline** - every incident keeps an activity log: creation, status changes (automatic) and team notes.
- **Search, filter, sort, pagination** - by text, status, severity and service; sort by newest/oldest/severity.
- **Dashboard** - active incident count, counts per status, active incidents by severity, average time to resolve.
- **Authorization** - any signed-in user can work on incidents; only the reporter can delete one.
- **Validation and error handling** - Zod validation on every input, one central error handler, clear field-level messages in the UI.
- **Automated tests** - Jest + Supertest for the API, Vitest + Testing Library for the UI.

## Tech stack

| Layer | Technology |
| --- | --- |
| Database | MongoDB with Mongoose |
| Backend | Node.js, Express 5, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, rate limiting |
| Frontend | React 19, React Router, Vite |
| Testing | Jest, Supertest, mongodb-memory-server, Vitest, React Testing Library |

## Architecture

```
incidentdesk/
├── server/                 Express API
│   ├── src/
│   │   ├── app.js          middleware + route wiring (exported for tests)
│   │   ├── server.js       DB connection + listen
│   │   ├── config/         env loading, DB connection
│   │   ├── models/         User, Incident (+ embedded timeline)
│   │   ├── routes/         URL -> middleware chain -> controller
│   │   ├── controllers/    business logic
│   │   ├── validators/     Zod schemas
│   │   ├── middleware/    auth, validate, central error handler
│   │   └── utils/          ApiError, token helpers, regex escape
│   ├── tests/              API + unit tests
│   └── scripts/seed.js     demo data
├── client/                 React app (Vite)
│   └── src/
│       ├── api.js          fetch wrapper (token, errors)
│       ├── context/        AuthContext
│       ├── pages/          Login, Register, Dashboard, Incidents, NewIncident, IncidentDetail
│       └── components/     Navbar, ProtectedRoute, IncidentForm, Badges, Pagination
└── docker-compose.yml      optional local MongoDB
```

Request flow: `route → requireAuth → validate (Zod) → controller → Mongoose model → JSON`. Any thrown error reaches the central handler, which maps it to a consistent `{ "error": { "message", "details?" } }` response.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### API summary

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Create account, returns token |
| POST | `/api/auth/login` | Log in, returns token |
| GET | `/api/auth/me` | Current user |
| GET | `/api/users` | List users (for the assignee dropdown) |
| GET | `/api/incidents` | List with `status`, `severity`, `service`, `q`, `sort`, `page`, `limit` |
| POST | `/api/incidents` | Create incident |
| GET | `/api/incidents/stats` | Dashboard statistics |
| GET | `/api/incidents/:id` | Incident with timeline |
| PATCH | `/api/incidents/:id` | Update fields / assignee |
| PATCH | `/api/incidents/:id/status` | Change status (workflow enforced) |
| POST | `/api/incidents/:id/notes` | Add a timeline note |
| DELETE | `/api/incidents/:id` | Delete (reporter only) |

## Setup and installation

**Prerequisites:** Node.js 20+ and a MongoDB instance (local install, MongoDB Atlas, or Docker).

```bash
git clone <your-repo-url>
cd incidentdesk
npm run install:all          # installs root, server and client dependencies
```

Create the server environment file:

```bash
# macOS / Linux
cp server/.env.example server/.env
# Windows (PowerShell)
copy server\.env.example server\.env
```

Edit `server/.env` and set `JWT_SECRET` to any long random string. `MONGODB_URI` defaults to `mongodb://127.0.0.1:27017/incidentdesk`.

**No MongoDB installed?** Start one with Docker: `docker compose up -d`.

## Running the application

```bash
npm run seed     # optional: demo user + sample incidents
npm run dev      # API on http://localhost:5000, web app on http://localhost:5173
```

Open **http://localhost:5173**. If you ran the seed, log in with `demo@incidentdesk.dev` / `Demo@1234`; otherwise register a new account.

Run the two parts separately if you prefer: `npm run dev --prefix server` and `npm run dev --prefix client`.

### Running the tests

```bash
npm test                      # server + client
npm test --prefix server      # API tests
npm test --prefix client      # UI tests
```

The API tests use an in-memory MongoDB (`mongodb-memory-server`), which is downloaded automatically on the first run. To use an existing database instead, set `TEST_MONGODB_URI`.

## Screenshots

| Dashboard | Incident list |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Incidents](docs/screenshots/incidents.png) |

| Incident detail and timeline | Login |
| --- | --- |
| ![Detail](docs/screenshots/detail.png) | ![Login](docs/screenshots/login.png) |

## AI development experience - Code0

I used an AI assistant in VS Code to help exercise the incident workflow with realistic example data. For each activity, I describe what I asked, how it helped, what I checked myself, and the result.

### 1. Creating a realistic incident
- **What I asked the assistant:** Suggest an example production incident I could enter in IncidentDesk.
- **How it helped:** It proposed a critical database-latency incident affecting the Authentication API, with a description suitable for triage.
- **What I verified independently:** I checked the incident list and confirmed the incident appeared with the expected title, service, and severity.
- **Outcome:** The example incident was created and later marked resolved.

### 2. Drafting a timeline note
- **What I asked the assistant:** Write a concise investigation note for the database-latency incident.
- **How it helped:** It suggested a note about investigating connection-pool saturation and slow queries.
- **What I verified independently:** The incident list confirmed the incident was resolved, but did not show its timeline, so I could not confirm whether the note was saved.
- **Outcome:** I had a ready-to-use note; the timeline still needs to be checked on the incident detail page.

### 3. Checking incident status
- **What I asked the assistant:** Help me determine whether the example incident was done and what to do next.
- **How it helped:** It explained which statuses in the incident list were resolved and which remained active.
- **What I verified independently:** I reviewed the list and confirmed the database-latency incident was resolved, while the checkout incident was investigating and the database connection-pool incident was open.
- **Outcome:** I could distinguish the completed incident from the two incidents still requiring follow-up.

## Testing and debugging

- **API (Jest + Supertest):** auth flow, duplicate email, generic login errors, CRUD, validation errors, filters/search/pagination, sort order, workflow transitions (valid and invalid), notes, authorization (403), stats (including empty database).
- **Unit tests:** Zod validators, regex escaping, token round-trip, error responses for malformed JSON and missing tokens.
- **UI (Vitest):** form validation, pagination controls, helpers.
- **Manual workflows checked:** register → create incident → assign → investigate → add note → resolve → reopen → delete.

## Known limitations

- The JWT is stored in `localStorage`, which is simple but exposed to XSS. An httpOnly cookie would be safer in production.
- Sorting by severity loads all matching incidents and ranks them in memory (fine for a small team; a numeric severity field with an index would scale better).
- No real-time updates; the UI refreshes on navigation or action.
- No email notifications, roles/permissions beyond "reporter can delete", or password reset.
- Search uses a case-insensitive regex, not a MongoDB text index.

## License

MIT
