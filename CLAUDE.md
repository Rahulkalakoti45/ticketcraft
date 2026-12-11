# TicketCraft

Event ticket booking app: `backend/` (Express, Prisma, PostgreSQL), `frontend/` (React, Vite, Tailwind), `e2e/` (Playwright).
Design: `docs/decisions.md`. Open questions and answers: `docs/assumptions.md`.

## Commands

- Backend tests (needs PostgreSQL and `backend/.env`): `npm test` in `backend/`
- Backend unit tests only (no database): `npm run test:unit` in `backend/`
- Mutation testing: `npm run test:mutation` in `backend/`
- Frontend tests: `npm test` in `frontend/`
- End-to-end (API and web must be running or startable): `npm test` in `e2e/`
- Type checks: `npm run typecheck` in `backend/` and `frontend/`
- Full test report: `scripts/test-report.sh`

## Working rules

- Test first: commit the failing test (`test:`), then the code (`feat:`), then any `refactor:`.
- Business rules live in services; services depend on repository interfaces and a `Clock`.
- Every API error uses `AppError` so the response shape stays `{ error: { code, message, details? } }`.
- Commits that used AI end with a `Co-authored-by:` trailer.
