# Proposal: Task Board MVP

## Intent

Build a minimal but production-quality Kanban board web app that students can use as a
hands-on teaching vehicle throughout the "Master Desarrollo con IA" course. The project
must be simple enough to understand end-to-end in one session, yet realistic enough to
practice every layer of a modern full-stack app: database schema, API routes, server
components, client interactivity, and automated testing.

The board ships with three fixed columns — **Todo**, **In Progress**, and **Done** — and
supports the fundamental CRUD lifecycle of a task: create, move between columns, and
delete. No authentication, no multi-user support, no realtime sync. Simplicity is a
feature here: students should be able to read and reason about every file without prior
Next.js experience.

---

## Scope

### In Scope

- **Database layer** — SQLite file via Drizzle ORM; single `tasks` table with `id`,
  `title`, `description`, `status`, `order`, and `created_at` columns; schema migration
  via `drizzle-kit push`
- **API routes** — four endpoints under `/api/tasks` using Next.js App Router Route
  Handlers: `GET /api/tasks`, `POST /api/tasks`, `PATCH /api/tasks/[id]`,
  `DELETE /api/tasks/[id]`
- **Board page** — `/` renders the Kanban board; layout is a Server Component; columns
  fetch initial data server-side so the page is SSR-ready with no loading flash
- **Task card interactivity** — Client Components handle move-column buttons (← →) and
  delete; no drag-and-drop in MVP (reduces complexity for first iteration)
- **Create task form** — modal or inline form with `title` (required) and `description`
  (optional); validated client-side with native form constraints; submitted via `fetch`
  to `POST /api/tasks`
- **Dark theme** — forced dark mode using the Gentleman Kanagawa Blur palette; defined
  as CSS custom properties in `globals.css` and consumed as Tailwind theme variables via
  `@theme inline`
- **Unit tests** — Vitest tests for each API route handler: happy path + edge cases
  (missing fields, non-existent task, db error)
- **E2E test** — single Playwright spec covering the main user flow: create task →
  verify it appears in Todo → move to In Progress → move to Done → delete

### Out of Scope

- User authentication or multi-user sessions
- Drag-and-drop reordering (deferred to a future iteration)
- Task due dates, labels, or priority fields
- Realtime updates (WebSockets / SSE)
- Deployment pipeline (Vercel, Docker, etc.)
- Pagination or search
- Optimistic UI updates beyond basic loading states

---

## Approach

The implementation follows a strict bottom-up order to respect TDD: database schema
first, then API routes with tests, then UI components.

### 1 — Database Schema (Drizzle ORM)

Define the schema in `src/db/schema.ts`:

```
tasks
  id          INTEGER PRIMARY KEY AUTOINCREMENT
  title       TEXT NOT NULL
  description TEXT DEFAULT ''
  status      TEXT NOT NULL DEFAULT 'todo'   -- 'todo' | 'in-progress' | 'done'
  order       INTEGER NOT NULL DEFAULT 0
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
```

`status` is stored as a plain string and validated at the API layer with Zod; no SQLite
CHECK constraint to keep the schema portable. A `drizzle.config.ts` at the project root
points to `./task-board.db` (gitignored).

### 2 — API Routes (Route Handlers)

Each handler lives in its own file under `src/app/api/tasks/`:

| File | Method | Behaviour |
|------|--------|-----------|
| `route.ts` | GET | Return all tasks ordered by `status, order, created_at` |
| `route.ts` | POST | Insert a new task; validate `title` (non-empty string) with Zod |
| `[id]/route.ts` | PATCH | Update `status` and/or `order`; 404 if task not found |
| `[id]/route.ts` | DELETE | Delete task by `id`; 404 if not found |

A shared `src/db/index.ts` module creates and exports a singleton `better-sqlite3`
connection so tests can inject a different in-memory database.

### 3 — UI Components

Component tree:

```
BoardPage (Server Component)
  └── KanbanBoard (Client Component)
        ├── KanbanColumn × 3
        │     └── TaskCard × n
        └── CreateTaskButton → CreateTaskModal
```

`BoardPage` fetches tasks once on the server and passes them as a prop to
`KanbanBoard`. All mutation callbacks (`onMove`, `onCreate`, `onDelete`) call the API
routes and trigger a `router.refresh()` to re-run the Server Component and get fresh
data — the simplest correct pattern without SWR or React Query.

### 4 — Dark Theme (Gentleman Kanagawa Blur)

The palette is set as CSS custom properties in `globals.css` under `@theme inline` so
Tailwind 4 can use them as first-class utility values:

| Variable | Value | Usage |
|----------|-------|-------|
| `--color-bg-base` | `#1a1b26` | Page background |
| `--color-bg-surface` | `#24283b` | Column background |
| `--color-bg-card` | `#1f2335` | Task card background |
| `--color-border` | `#3b4261` | Card and column borders |
| `--color-text-primary` | `#c0caf5` | Main text |
| `--color-text-muted` | `#565f89` | Secondary / placeholder text |
| `--color-accent-blue` | `#7aa2f7` | Buttons, focus rings |
| `--color-accent-green` | `#9ece6a` | "Done" column accent |
| `--color-accent-yellow` | `#e0af68` | "In Progress" column accent |
| `--color-accent-red` | `#f7768e` | Delete / destructive actions |

### 5 — Testing Strategy (Strict TDD)

Tests are written BEFORE the implementation code.

**Unit tests (Vitest)** — Each API handler is tested in isolation by importing the
handler function directly and calling it with a `Request` mock. The Drizzle client is
replaced with a `better-sqlite3` in-memory database seeded per test. Tests live next to
the source file (`*.test.ts`).

**E2E test (Playwright)** — A single `tests/board.spec.ts` file runs against the dev
server (`http://localhost:3000`). It uses Page Object Model for the board page and
exercises the happy path end-to-end. The spec is the contract: if it passes, the MVP is
done.

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| `better-sqlite3` requires native bindings; may fail on student machines with unusual Node versions or ARM Macs running Rosetta | High — blocks all DB work | Pin `better-sqlite3 ^12` and document the `npm rebuild` step; add a fallback note in the README for NVM users |
| Next.js 16 (installed) has breaking changes vs 15 — some App Router APIs may differ from course materials | Medium — silent bugs that look like student errors | Read `node_modules/next/dist/docs/` before writing any Route Handler code; document any deviation found |
| Tailwind 4 `@theme inline` is different from v3 `theme.extend` — students familiar with v3 will be confused | Low — cosmetic friction | Include a comment block in `globals.css` explaining the v4 pattern; add a reference link |
| SQLite WAL mode conflicts when dev server restarts mid-test | Low — intermittent test failures | Open the DB connection with `{ timeout: 5000 }` and use `PRAGMA journal_mode=WAL` on init |
| Playwright tests flaky if `router.refresh()` is not awaited properly in tests | Medium — CI failures | Use `page.waitForResponse('/api/tasks')` after mutations instead of fixed timeouts |

---

## Rollback Plan

The project currently has no application code beyond the Next.js scaffolding. If the
implementation introduces breaking changes (e.g., corrupts the SQLite file, breaks the
dev server), rollback is trivial:

1. Delete `task-board.db` — resets all data.
2. `git checkout src/` — restores the scaffolded state.
3. `rm -rf node_modules && npm install` — if native bindings are corrupted.

No migrations have been run in production. There is no deployment to roll back.

---

## Success Criteria

- Running `npm run dev` shows a dark Kanban board with three columns and zero errors in
  the browser console
- A user can create a task by filling the form and clicking "Add Task"; the card
  appears in the **Todo** column immediately
- A user can move a task from **Todo** → **In Progress** → **Done** using arrow buttons
  on the card
- A user can delete any task; it disappears from the board immediately
- All Vitest unit tests pass (`GET`, `POST`, `PATCH`, `DELETE` handlers, including error
  cases for missing fields and non-existent IDs)
- The Playwright E2E spec passes end-to-end against the local dev server
- `tsc --noEmit` exits with 0 (no TypeScript errors in strict mode)
- The database schema is defined via Drizzle and `drizzle-kit push` applies it without
  errors on a clean environment
