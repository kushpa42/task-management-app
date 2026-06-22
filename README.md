# To-do Task Manager

A small task management application with a .NET 8 backend, React + TypeScript frontend, and SQLite persistence.

## Layout

```
backend/         .NET 8 web API (Program.cs, Controllers, Data, Models, Dtos, Auth)
backend.tests/   xUnit integration tests against the real HTTP pipeline
frontend/        Vite + React + TypeScript
e2e/             Playwright tests that auto-boot backend + frontend
```

## Run it

You need **.NET 8 SDK** and **Node 18+**.

```bash
# 1. Backend  (http://localhost:5095)
cd backend
dotnet run

# 2. Frontend (http://localhost:5173)  — in a second terminal
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>, register an account, and start adding tasks. The SQLite file is created at `backend/app.db` on first run.

## What's built

- **Auth.** Register and login with email + password. Passwords hashed with BCrypt. JWT (HS256) with 24h expiry; stored client-side in `localStorage`. Every `/tasks` endpoint is `[Authorize]` and scopes queries to the current user.
- **Tasks.** Title, optional description, optional due date, priority (low/medium/high), completed flag, `createdAt`/`updatedAt`/`deletedAt`. I allow tasks to be created that have a due date in the past because users might want to track them. Rows are kept in the database with `DeletedAt` set, and hidden from both list and get endpoints.
- **API.** `POST /auth/register`, `POST /auth/login`, `GET /tasks`, `GET /tasks/{id}`, `POST /tasks`, `PATCH /tasks/{id}`, `DELETE /tasks/{id}`. List supports `?status=open|done|all`, `?priority=low|medium|high`, `?sort=createdAt|dueDate` (due-date sort puts nulls last). Validation errors return `400` with a `{ error, details }` body.
- **Frontend.** React + Vite + TypeScript, React Router. Login, register, and tasks pages. Filters (status, priority) and sort (newest, due date). Create/edit modal with inline field-level validation and surfaced API errors. Delete confirmation. Empty / loading / error states. Overdue badge for past-due open tasks.
- **Persistence.** SQLite file (`backend/app.db`). Schema created at startup via `EnsureCreated()`.

## Architecture notes

- **One backend project, no repository layer.** The controller talks to `AppDbContext` directly. CQRS-on-CRUD and one-implementation abstractions might be overkill.
- **One frontend project, no UI library.** Plain CSS in `styles.css`. The app is small enough that a design system would be more code than the app.
- **Migrations.** Skipped in favor of `EnsureCreated()`. An application with multiple entities and more feature work across many developers should use them.
- **Cross-user access returns 404.** This is intentional. 403 would leak the existence of another user's resource. Tests assert this.

## Tests

### Backend integration tests

```bash
cd backend.tests
dotnet test
```

14 integration tests, all hitting the real HTTP pipeline via `WebApplicationFactory` against an in-memory SQLite database. They focus on the two areas that matter:

- **Ownership** (`OwnershipTests`) — user A cannot read, update, or delete user B's task; the list endpoint returns only the caller's tasks; soft-deleted tasks are hidden; unauthenticated calls return 401.
- **Validation** (`ValidationTests`) — empty / missing / oversized titles are rejected on create and edit; invalid priorities, weak passwords, and bad email formats are rejected; wrong password returns 401.

Cross-user access returns 404, not 403, so the API doesn't leak the existence of another user's resource.

### End-to-end tests

```bash
cd e2e
npm install
npx playwright install chromium   # one-time
npm test
```

Three Playwright tests against a real browser. They auto-boot the backend (on its own `app.e2e.db` file, deleted before each run) and the Vite dev server, then drive the actual UI. Three tests is deliberate because E2E coverage is expensive to maintain, and the backend integration suite already proves the API contract. These tests exist to catch failures at the **seam between front-end and back-end** that unit/integration tests can't see.

- **`tasks-crud.spec.ts`** — full happy path through the UI: register → create task with priority and due date → toggle complete → edit → delete with confirm.
- **`tasks-crud.spec.ts`** — empty-title submission shows an inline validation error and does not create a task (proves the validation surfacing wires up correctly).
- **`ownership.spec.ts`** — two users in separate browser contexts each create a task; each only sees their own. Proves the JWT is correctly attached per-session and the API filters per user, as seen through the UI.

## What I deliberately left out, and why

- **Refresh tokens, logout-server-side, token rotation.** A single 24h JWT is enough for the auth loop. We can add refresh tokens and a revocation story (token blacklist or short-lived access + refresh token pattern) from user feedback.
- **Password reset / email verification.** No SMTP, no email-bearing flows. We should probably add this in the near future. It is likely that users will need to reset their passwords.
- **Rate limiting and account lockout.** No throttling on `/auth/login`. Production needs it (e.g. ASP.NET Core rate limiter or a reverse proxy). I would add as we get more users. We should definitely have a plan for this.
- **No trash / restore UI.** I added `DeletedAt` to the model so the database keeps an audit trail and a future restore feature is cheap, but I didn't build a way to view or restore deleted tasks. Listing deleted items would be a few lines of API + a new page; out of scope here.
- **Pagination.** The list endpoint returns all of a user's tasks. Fine for a single user with tens-to-hundreds of items; We can do pagination (`?limit/?offset` or cursor) once a user could realistically have thousands.
- **CI, observability, Dockerfile, ADRs.** Out of scope.
- **A separate Domain / Application / Infrastructure projects layout.** One CRUD entity and a few endpoints don't justify the effort.

## What I'd do with more time

- **Password rest** Users will forget their passwords and/or email.
- **Pagination + server-side text search.** Once you can imagine a user having more than ~50 tasks, the all-rows list endpoint starts to bite.
- **Refresh tokens** behind an HttpOnly cookie, with `localStorage` access tokens kept short-lived (~15 min). Closes the XSS / token-lifetime gap.
- **Login rate-limiting** via the built-in `AddRateLimiter` (fixed window on the email + IP key).
- **Optimistic UI updates** on toggle/edit instead of waiting for the API. Right now the checkbox flicks back if the server fails.
- **A small frontend test or two** — at minimum a Playwright spec covering register → create → edit → delete.
- **`dotnet ef migrations`** instead of `EnsureCreated()`, so schema changes can ship safely.
- **Trash view + restore endpoint** to use the `DeletedAt` field.
