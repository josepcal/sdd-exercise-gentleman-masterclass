# Design: Task Board MVP

## Architecture Decision Records

### ADR-1: SQLite via Drizzle ORM as the persistence layer

**Status**: Accepted

**Context**: A Kanban teaching app needs a real database to demonstrate data persistence, migrations, and ORM patterns. The options are SQLite (file-based, zero infrastructure), PostgreSQL (production-grade, requires a server), or plain JSON files (trivial, no SQL skills taught).

**Decision**: SQLite with Drizzle ORM and `better-sqlite3` as the synchronous driver.

**Consequences**:
- Zero infrastructure — students clone, run `npm run dev`, and it works
- Drizzle's schema-first approach (`schema.ts`) mirrors how teams write real migrations
- `better-sqlite3` is synchronous, which simplifies API route code (no `await db.execute`)
- Not suitable for multi-process deployments (a deliberate limitation, acceptable for a teaching context)
- Students learn: schema definition, type inference from schema, `drizzle-kit` for migrations

---

### ADR-2: Server Components for data fetching, Client Components for interactivity

**Status**: Accepted

**Context**: Next.js App Router introduces a hard boundary between Server Components (SC) and Client Components (CC). A common student mistake is marking everything `"use client"`, which abandons the RSC model entirely and loses its benefits (zero JS for static UI, direct DB access, no API round-trip for initial render).

**Decision**: Apply the container-presentational pattern at the SC/CC boundary.

| Layer | Type | Responsibility |
|-------|------|----------------|
| `BoardPage` | Server Component | Fetches all tasks from DB, passes to `BoardShell` |
| `BoardShell` | Client Component | Owns drag state, optimistic updates, column layout |
| `TaskCard` | Client Component | Displays a single task, emits drag events |
| `AddTaskForm` | Client Component | Controlled form, calls Server Action on submit |
| `KanbanColumn` | Client Component | Drop target, renders `TaskCard` list |

**Consequences**:
- `BoardPage` queries the DB directly (no HTTP round-trip for initial render)
- Only interactive pieces ship JS to the browser
- Teaching moment: students can see where `"use client"` is needed and WHY
- Drag-and-drop must be fully client-side (no RSC for that interaction)

---

### ADR-3: REST API routes for mutations (not Server Actions as the sole mechanism)

**Status**: Accepted

**Context**: Next.js Server Actions are ergonomic for form submissions but abstract away HTTP semantics. For a masterclass on AI integration (future module), students need explicit REST endpoints they can call from agents, curl, or Postman. Additionally, REST routes are more testable in isolation with Vitest.

**Decision**: Expose a REST API under `src/app/api/tasks/` for all CRUD operations. Server Actions are used only for the `AddTaskForm` submit as a teaching contrast.

**Consequences**:
- Students learn both patterns (REST routes and Server Actions) and can compare them
- API routes are independently testable with Vitest (no Next.js runtime needed for unit tests)
- Slight duplication: the `AddTaskForm` Server Action calls the same DB query functions used by the REST handlers — shared via `src/lib/tasks/queries.ts`
- Status update (drag-drop) uses `PATCH /api/tasks/[id]` — clean REST semantics

---

## Database Schema

```typescript
// src/db/schema.ts
import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const tasks = sqliteTable("tasks", {
  id:          text("id").primaryKey(),                    // nanoid, e.g. "task_abc123"
  title:       text("title").notNull(),
  description: text("description").notNull().default(""),
  status:      text("status", {
                 enum: ["todo", "in_progress", "done"]
               }).notNull().default("todo"),
  position:    real("position").notNull().default(0),      // float for cheap re-ordering
  createdAt:   integer("created_at", { mode: "timestamp" })
                 .notNull()
                 .$defaultFn(() => new Date()),
  updatedAt:   integer("updated_at", { mode: "timestamp" })
                 .notNull()
                 .$defaultFn(() => new Date()),
});

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
```

`position` uses a float so columns can be reordered without renumbering all rows (insert between two items by taking the midpoint). `id` uses `nanoid` to keep URLs human-friendly and avoid integer leakage.

---

## API Design

| Method | Path | Body | Response | Description |
|--------|------|------|----------|-------------|
| `GET` | `/api/tasks` | — | `Task[]` | All tasks, ordered by `status`, then `position` |
| `POST` | `/api/tasks` | `{ title, description? }` | `Task` | Create task in `todo` at end of column |
| `PATCH` | `/api/tasks/[id]` | `{ status?, position?, title?, description? }` | `Task` | Partial update (drag-drop sends `status`+`position`) |
| `DELETE` | `/api/tasks/[id]` | — | `204` | Hard delete |

All routes return `{ error: string }` with appropriate HTTP status on failure. Input is validated with Zod before touching the DB.

---

## Component Architecture

```
BoardPage (SC — reads DB directly)
└── BoardShell (CC — "use client", owns drag state)
    ├── KanbanColumn × 3 (CC — drop target per status)
    │   └── TaskCard × N (CC — draggable, shows title/description)
    └── AddTaskForm (CC — controlled form, Server Action on submit)
```

Data flow for drag-and-drop (status change):

```
User drags card
      │
TaskCard fires onDrop
      │
BoardShell: optimistic state update (instant UI)
      │
PATCH /api/tasks/[id] { status, position }
      │
  success ──→ no-op (UI already updated)
  error   ──→ revert optimistic state + toast
```

---

## File Structure

```
src/
├── app/
│   ├── api/
│   │   └── tasks/
│   │       ├── route.ts          # GET /api/tasks, POST /api/tasks
│   │       └── [id]/
│   │           └── route.ts      # PATCH /api/tasks/[id], DELETE /api/tasks/[id]
│   ├── board/
│   │   └── page.tsx              # BoardPage — Server Component (entry point)
│   ├── layout.tsx                # Root layout (fonts, dark theme class)
│   ├── globals.css               # Tailwind 4 @import + Kanagawa Blur theme vars
│   └── page.tsx                  # Redirect to /board
│
├── components/
│   └── board/
│       ├── BoardShell.tsx        # "use client" — drag state, column layout
│       ├── KanbanColumn.tsx      # "use client" — drop target
│       ├── TaskCard.tsx          # "use client" — draggable card
│       └── AddTaskForm.tsx       # "use client" — form + Server Action
│
├── db/
│   ├── index.ts                  # Drizzle client singleton (better-sqlite3)
│   └── schema.ts                 # Table definitions + inferred types
│
├── lib/
│   └── tasks/
│       ├── queries.ts            # DB query functions (shared by API routes + Server Actions)
│       └── validations.ts        # Zod schemas for API input
│
└── actions/
    └── tasks.ts                  # Server Actions (AddTaskForm submit)
```

---

## Styling Approach

Tailwind 4 uses CSS-first configuration via `@theme` in `globals.css`. No `tailwind.config.js` needed.

```css
/* src/app/globals.css */
@import "tailwindcss";

@theme inline {
  /* Kanagawa Blur palette */
  --color-bg-base:      #1f1f28;   /* sumiInk0 */
  --color-bg-surface:   #2a2a37;   /* sumiInk3 */
  --color-bg-card:      #363646;   /* sumiInk4 */
  --color-text-primary: #dcd7ba;   /* fujiWhite */
  --color-text-muted:   #727169;   /* fujiGray */
  --color-accent-blue:  #7e9cd8;   /* crystalBlue */
  --color-accent-green: #98bb6c;   /* springGreen */
  --color-accent-red:   #e46876;   /* peachRed */
  --color-border:       #54546d;   /* sumiInk6 */
}
```

Dark theme is always-on (no system preference toggle for the MVP). The `<html>` element receives `class="dark"` statically in `layout.tsx`. All components use semantic color names (`bg-bg-card`, `text-text-primary`) rather than raw Tailwind palette values — this ensures the teaching material stays readable and color changes require touching one file.

---

## Testing Strategy

| Layer | What | Tool | Approach |
|-------|------|------|----------|
| Unit | `queries.ts` functions | Vitest | In-memory SQLite (`:memory:`) via `better-sqlite3` |
| Unit | Zod validators in `validations.ts` | Vitest | Pure function tests, no DB needed |
| Unit | `TaskCard`, `KanbanColumn` render | Vitest + Testing Library | Render with props, assert output |
| E2E | Full Kanban flow (create, drag, delete) | Playwright | Against `next dev` with a test DB seeded via script |

Test DB isolation strategy: Vitest tests each create a fresh `:memory:` DB via a shared `createTestDb()` helper. Playwright tests use `DATABASE_URL=./test.db` with a `beforeAll` seed script.

---

## Migration / Rollout

1. Run `drizzle-kit generate` to create the initial migration file under `drizzle/`
2. Run `drizzle-kit migrate` (or `push` for dev) to apply the schema to `local.db`
3. `local.db` is `.gitignore`d — students start with an empty DB on first clone
4. Seed script (`src/db/seed.ts`) populates sample tasks for the teaching demo

No production deployment is in scope for the MVP.

---

## Open Questions

- [ ] Should drag-and-drop use the native HTML5 Drag and Drop API or a library (`@dnd-kit/core`)? Native API is more instructive but clumsier on mobile. Decision deferred to implementation phase.
- [ ] `position` float strategy: use gap of `1000` between items initially (easy to insert between), or use fractional indexing? Both work for MVP scale.
