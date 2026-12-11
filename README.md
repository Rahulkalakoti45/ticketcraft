# 🎟️ TicketCraft

A full-stack event ticket booking system, built test-first. Users find concerts, conferences, sports and theatre events, book seats and get a QR ticket; admins manage events and watch sales.

### 🌐 Live demo: **https://ticketcraft-production.up.railway.app**

Log in as `demo@ticketcraft.dev` / `Demo@12345`, or as admin with `admin@ticketcraft.dev` / `Admin@12345`. API docs: [/api/docs](https://ticketcraft-production.up.railway.app/api/docs).

![Events page](docs/screenshots/02-events.png)

**Highlights**

- 🔒 **Overselling is impossible.** Seats are taken with one conditional SQL update, proven by a test that fires 20 bookings at the same moment for 5 seats ([why](docs/decisions.md#1-seats-are-taken-with-one-conditional-update)).
- 🧪 **190 automated tests**: 127 backend (unit and integration against real PostgreSQL), 61 frontend, and 2 end-to-end journeys in a real browser. Backend coverage 94%, frontend 89%.
- 🧬 **Mutation testing** with Stryker scores **97.5%** on the business logic: the tests catch deliberately broken code, not just run it ([how it changed the design](docs/decisions.md#2-the-database-decides-the-service-explains)).
- 🔴🟢🔵 **Red → green → refactor** is visible in the commit history: every feature starts with a `test:` commit that fails.
- 🚀 Deployed on Railway; one-command local setup with Docker; CI on GitHub Actions; interactive API docs.

---

## Contents

1. [Features](#features)
2. [Screenshots](#screenshots)
3. [Tech stack](#tech-stack)
4. [Architecture](#architecture)
5. [Getting started](#getting-started)
6. [API](#api)
7. [Testing](#testing)
8. [Deployment](#deployment)
9. [My AI Usage](#my-ai-usage)
10. [What I would do next](#what-i-would-do-next)

## Features

**Everyone (logged in)**
- Register and log in (JWT); sessions expire safely and log the user out
- Browse upcoming events, soonest first, with live seat counts ("Only 3 seats left" turns red)
- Search by text (name, venue, code), category, date range and price range, combined
- Book 1 or more tickets in a dialog with a live total; **Book** is disabled when an event is sold out or has started
- **My bookings** with Upcoming, Past and Cancelled tabs, a QR code per ticket, and Cancel while still allowed

**Admins**
- Dashboard with revenue, tickets sold, upcoming events and seats on sale, overall and per event
- Create, edit and delete events; add seats
- Events with confirmed bookings cannot be deleted, so nobody silently loses a ticket

**Business rules** (all from the brief, all tested): unique event codes, whole-number ticket counts from 1 to the seats left, no booking of started events, price stored at booking time, cancel only by the owner, only before the start, only once. My answers to the questions the brief leaves open are in [docs/assumptions.md](docs/assumptions.md).

## Screenshots

| | |
|---|---|
| ![Login](docs/screenshots/01-login.png) Login | ![Filter](docs/screenshots/03-filter-concerts.png) Filtering by category |
| ![Booking](docs/screenshots/04-booking-dialog.png) Booking dialog | ![My bookings](docs/screenshots/05-my-bookings.png) My bookings with QR tickets |
| ![Admin](docs/screenshots/06-admin-dashboard.png) Admin dashboard | ![New event](docs/screenshots/07-admin-new-event.png) Creating an event |
| ![Mobile](docs/screenshots/08-mobile.png) Mobile | ![API docs](docs/screenshots/09-api-docs.png) API docs at `/api/docs` |

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| API | Node.js, TypeScript, Express 5 | Typed end to end; Express 5 forwards async errors to one handler |
| Database | PostgreSQL with Prisma | Real transactions and row locks for safe seat updates; typed queries and migrations |
| Validation | Zod | One schema validates input and gives typed data |
| Auth | JWT, bcrypt | Stateless tokens; slow password hashing |
| Frontend | React 19, Vite, Tailwind CSS 4, TanStack Query, React Router | Server state is cached and refreshed instead of hand-managed |
| Tests | Vitest, Supertest, Testing Library, Playwright, Stryker | Unit, integration, component, end-to-end and mutation testing |
| Ops | Docker Compose, GitHub Actions, Swagger UI | One-command setup, CI on every push, self-documenting API |

## Architecture

```mermaid
flowchart LR
  UI[React SPA] -->|JSON + JWT| R[Routes<br/>validate with Zod]
  R --> S[Services<br/>business rules]
  S --> P[(Repository interfaces)]
  P --> A[Prisma adapters] --> DB[(PostgreSQL)]
  S --> C[Clock]
```

- **Folders by feature**, not by layer: `auth/`, `events/`, `bookings/`, `admin/`, each with its routes, service, repository, schema and DTOs.
- **Services depend on interfaces** (`EventRepository`, `BookingRepository`, `Clock`), so the rules are unit-tested with in-memory fakes and a fake clock, and integration-tested against the real database.
- `createApp()` takes its dependencies as arguments; nothing reads global state.
- Design decisions with their reasons: [docs/decisions.md](docs/decisions.md).

```
ticketcraft/
├── backend/
│   ├── prisma/            schema.prisma, migrations, seed.ts
│   ├── src/
│   │   ├── auth/          register, login, JWT, requireAuth / requireAdmin
│   │   ├── events/        CRUD, search, add seats
│   │   ├── bookings/      book, cancel, my bookings (race-safe repository)
│   │   ├── admin/         sales stats
│   │   ├── shared/        AppError, error handler, Clock
│   │   ├── docs/          OpenAPI document
│   │   └── app.ts         builds the app from its dependencies
│   └── test/              integration specs, unit/ specs, in-memory fakes
├── frontend/src/
│   ├── api/               typed client and types
│   ├── features/          auth/, events/, bookings/, admin/  (pages, components, tests)
│   ├── components/        Button, Modal, Toast, Layout, empty and loading states
│   └── lib/               pure display rules (availability, formatting) with tests
├── e2e/                   Playwright journeys and screenshot capture
├── docs/                  assumptions, decisions, test report, screenshots
├── prompts/               AI chat history
└── docker-compose.yml, .github/workflows/ci.yml, render.yaml
```

## Getting started

### Option 1: Docker (one command)

Needs Docker Desktop.

```bash
docker compose up --build
```

Open **http://localhost:8080**. API docs: **http://localhost:8080/api/docs**. The database is migrated and filled with demo data.

### Option 2: Run locally

Needs Node.js 20+ and PostgreSQL 14+.

```bash
# 1. Databases
createdb ticketcraft_dev
createdb ticketcraft_test

# 2. API (http://localhost:4000)
cd backend
cp .env.example .env          # then set your PostgreSQL user/password in the URLs
npm install
npx prisma migrate dev        # creates the tables
npm run db:seed               # demo admin, user and events
npm run dev

# 3. Web app (http://localhost:5173), in a second terminal
cd frontend
npm install
npm run dev
```

The web app proxies `/api` to port 4000 during development.

### Demo accounts (created by the seed script)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@ticketcraft.dev` | `Admin@12345` |
| User | `demo@ticketcraft.dev` | `Demo@12345` |

Or register a new account; new accounts are always normal users.

## API

All routes except register and login need `Authorization: Bearer <token>`. Full interactive docs: `/api/docs`.

| Method | Path | Who | Description |
|---|---|---|---|
| POST | `/api/auth/register` | anyone | Create an account, returns `{ user, token }` |
| POST | `/api/auth/login` | anyone | Log in, returns `{ user, token }` |
| GET | `/api/events` | user | Upcoming events, soonest first |
| GET | `/api/events/search` | user | Filters: `q`, `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| GET | `/api/events/:id` | user | One event |
| POST | `/api/events` | admin | Create an event |
| PUT | `/api/events/:id` | admin | Update an event (any subset of fields) |
| DELETE | `/api/events/:id` | admin | Delete (refused while confirmed bookings exist) |
| POST | `/api/events/:id/add-seats` | admin | `{ "seats": 50 }` |
| POST | `/api/events/:id/book` | user | `{ "tickets": 2 }` |
| GET | `/api/bookings/me` | user | The user's bookings, newest first |
| POST | `/api/bookings/:id/cancel` | owner | Cancel a booking |
| GET | `/api/admin/stats` | admin | Revenue and tickets sold, total and per event |

Errors always look like this:

```json
{ "error": { "code": "NOT_ENOUGH_SEATS", "message": "Only 2 seats left" } }
```

| Status | When |
|---|---|
| 400 | Invalid input (`VALIDATION_ERROR`, with `details` per field) |
| 401 | Missing, invalid or expired token; wrong login |
| 403 | Not allowed (not an admin, not your booking) |
| 404 | Event or booking not found |
| 409 | Conflict with the current state: `EMAIL_TAKEN`, `EVENT_CODE_TAKEN`, `NOT_ENOUGH_SEATS`, `EVENT_STARTED`, `ALREADY_CANCELLED`, `EVENT_HAS_BOOKINGS` |

## Testing

```bash
cd backend && npm test             # 127 tests: integration (real PostgreSQL) + unit
cd backend && npm run test:unit    # unit tests only, no database, ~1 second
cd backend && npm run test:mutation
cd frontend && npm test            # 61 component and page tests
cd e2e && npm install && npm test  # browser journeys (starts the servers if needed)
./scripts/test-report.sh           # runs everything and writes docs/test-report.md
```

**Latest results: [docs/test-report.md](docs/test-report.md)**

| Suite | Tests | Coverage |
|---|---|---|
| Backend | 127 passed | 94% lines, 96% branches |
| Frontend | 61 passed | 89% lines, 87% branches |
| End-to-end | 2 journeys passed | admin creates → user registers, searches, books, cancels → admin deletes |
| Mutation (Stryker) | 97.5% score | `booking.service` 100%, `event.service` 95% |

What the tests check, beyond the happy paths:
- **Concurrency:** 20 simultaneous bookings for 5 seats sell exactly 5; a double cancel returns seats once.
- **Every business rule** from the brief, including boundaries: booking exactly the seats left, an event starting this very second, a cancelled booking of a past event.
- **Invalid input never changes state:** after a rejected booking, the seat count is checked to be unchanged.
- **Time:** a fake clock makes "started" and "upcoming" deterministic.

### TDD in the commit history

Each feature is a pair of commits: `test: add failing tests for …` followed by `feat: implement …`, then a `refactor:` where one was due. Two honest exceptions are noted in their commit messages: some page-level frontend tests were written after the pages, and the unit tests for the services were added after the integration tests to make mutation testing fast.

## Deployment

**Live:** https://ticketcraft-production.up.railway.app (Railway: one service plus a PostgreSQL database).

The app deploys as **one service**: the root `Dockerfile` builds the web app and the API into one image, the API serves the web app, and each start applies database migrations and loads the demo data without touching existing bookings. The service needs two settings: `DATABASE_URL` and `JWT_SECRET`.

**Railway** (how the live demo runs):

```bash
railway init --name ticketcraft
railway add --database postgres
railway add --service ticketcraft --variables 'DATABASE_URL=${{Postgres.DATABASE_URL}}'
openssl rand -hex 32 | railway variable set JWT_SECRET --stdin --service ticketcraft
railway up --service ticketcraft
railway domain --service ticketcraft
```

**Render** (free alternative): Render dashboard → **New → Blueprint** → this repository → **Apply**. `render.yaml` creates the database and the service.

**Check a deployment** with the browser journeys: `cd e2e && BASE_URL=https://your-app.example npm test`. They pass against the live demo.

## My AI Usage

I used AI throughout this project, openly, as the brief asks. Every commit that involved AI has a `Co-authored-by:` trailer, and the complete chat history is in [`prompts/`](prompts/).

**Tools**
- **Claude Code** (Claude Opus 5.5), in the Claude desktop app.

**How I used it**
- **Research and planning:** I asked it to research how Incubyte works (its craft values and the public structure of its repositories) and to turn the brief into a plan: stack, folder structure, data model, the order of TDD slices, and which "extra" features were worth the time.
- **Tests first:** for each slice, Claude drafted the failing tests from the business rules in the brief and ran them to confirm they failed before any implementation existed. The commit history shows each red step before its green step.
- **Implementation:** Claude wrote the code to make each set of tests pass, then refactored.
- **Finding weak tests:** Claude set up Stryker mutation testing. The first score was 61%, which exposed untested error messages and boundaries; the new tests and a simplification of the booking logic raised it to 97.5%.
- **Checking the real app:** Claude ran the app in a browser, booked tickets, looked at the screens, and fixed what it found (revenue shown as "Free" instead of ₹0, the mobile menu wrapping, misleading dialog text, demo dates in the wrong time zone).
- **Docs:** the README, assumptions and design decisions were drafted with Claude.

**Being honest about the process**
- Commit messages say which tests came first and which were added after the code.
- Every decision in [docs/assumptions.md](docs/assumptions.md) is written down with its reason so it can be questioned and defended.

- I set the direction at each step: research Incubyte's way of working first, then pick the features that fit the brief, then build, then publish. I went with the recommendation to skip ideas that did not fit (blockchain tickets, timed seat holds), because they conflict with the brief or cost too much time.
- I asked for an honest rating of the result instead of praise, and acted on the gaps it named.

**Reflection**

This was a great learning experience. Claude Code explained the reason behind each choice as it worked, and I learned a lot of wonderful things I had not seen before:

- **TDD is a way of thinking, not just testing.** Writing the failing test first forced every business rule in the brief to be stated exactly before any code existed: what happens at exactly zero seats, at the exact second an event starts, when the same cancel arrives twice.
- **Race conditions are real.** I learned why "read the seats, check, then write" can oversell the last ticket, and how one conditional `UPDATE` inside a transaction makes overselling impossible. Seeing a test fire 20 bookings at once and sell exactly 5 seats made it concrete.
- **Coverage is not the same as good tests.** Mutation testing showed tests that ran the code but would not have noticed it was wrong. Fixing them took the score from 61% to 97.5%, and even showed that one check in the code was redundant.
- **Design for testing.** Injecting a clock and putting services behind repository interfaces is what made fast, reliable tests possible.

AI made me much faster: in one afternoon I could build, test and document a full-stack app with CI. The flip side is that speed means nothing unless I understand the code I submit. So I am going through every decision in `docs/decisions.md` and `docs/assumptions.md` until I can explain and defend it myself. Next time I would write more of the tests by hand first and use AI to challenge them, rather than to draft them.

## What I would do next

- Hold seats for a few minutes during checkout and add payments
- Email the QR ticket, and a check-in screen that scans it
- Rate limiting on login, refresh tokens instead of a one-day JWT
- Waitlist for sold-out events that notifies people when seats are released
- Pagination for the event list once there are hundreds of events
