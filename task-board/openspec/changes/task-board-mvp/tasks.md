# Tasks: Task Board MVP

> Implementation checklist for the Task Board MVP change.
> Order: database → validations → query layer → API routes → tests → UI components → theme → E2E.
> Strict TDD: test file is written BEFORE the implementation it covers (RED → GREEN → REFACTOR).
> All tasks are marked done — this change is complete and serves as a teaching reference.

---

## T-01: Database schema and Drizzle client
**Status**: [x] done
**Files**: `src/db/schema.ts`, `src/db/index.ts`, `drizzle.config.ts`
**Depends on**: —
**Spec coverage**: SC-06, SC-07, SC-08, SC-09

### What
Define the `tasks` table using Drizzle ORM's schema-first API. Export inferred `Task` and `NewTask` types. Create the singleton Drizzle client backed by `better-sqlite3`. Add `drizzle.config.ts` pointing to `./local.db`.

`schema.ts` columns: `id` (nanoid text PK), `title` (text, not null), `description` (text, default `""`), `status` (text enum `todo | in_progress | done`, default `"todo"`), `position` (real, default `0`), `createdAt` and `updatedAt` (integer timestamps with `$defaultFn`).

`index.ts` exports a `db` singleton. The module accepts an optional `DATABASE_URL` env var so tests can inject `:memory:` or a separate file path.

Run `drizzle-kit push` to apply the schema to the local development database.

### Acceptance
- `src/db/schema.ts` compiles with `tsc --noEmit` and exports `Task`, `NewTask`, `tasks`
- `src/db/index.ts` exports a `db` singleton; importing it twice returns the same instance
- `drizzle-kit push` creates the `tasks` table in `local.db` without errors
- `local.db` is listed in `.gitignore`

---

## T-02: Zod validation schemas
**Status**: [x] done
**Files**: `src/lib/tasks/validations.ts`
**Depends on**: T-01
**Spec coverage**: SC-07, SC-08, SC-10

### What
Define Zod schemas for every API input shape. These are pure functions — no DB dependency — so they can be tested cheaply and imported by both route handlers and Server Actions.

Schemas to define:
- `createTaskSchema` — requires `title` (non-empty string), optional `description` (string), optional `status` (enum), optional `position` (non-negative number)
- `updateTaskSchema` — all fields optional: `title`, `description`, `status` (enum), `position` (non-negative number); at least one field required (`.refine(...)`)
- `taskStatusSchema` — the `"todo" | "in_progress" | "done"` enum used by both schemas

Export a helper `parseOrUnprocessable(schema, body)` that returns `{ data } | { error, status: 422 }` to keep route handlers free of try/catch boilerplate.

### Acceptance
- All schemas live in `src/lib/tasks/validations.ts`
- `createTaskSchema.parse({ title: "" })` throws (empty string rejected)
- `updateTaskSchema.parse({})` throws (empty object rejected — at least one field required)
- `taskStatusSchema.parse("invalid")` throws
- `parseOrUnprocessable` returns `{ status: 422, error: ... }` for invalid input, `{ data }` for valid input
- File has zero runtime dependencies beyond `zod`

---

## T-03: DB query functions (write tests first — RED)
**Status**: [x] done
**Files**: `src/lib/tasks/queries.test.ts`
**Depends on**: T-01, T-02
**Spec coverage**: SC-06, SC-07, SC-08, SC-09

### What
Write the Vitest test file for `src/lib/tasks/queries.ts` BEFORE the implementation exists. Tests will fail (RED phase). This is intentional — the failing tests define the contract.

Create a `createTestDb()` helper inside the test file that:
1. Opens a `better-sqlite3` in-memory database
2. Creates a Drizzle client from it
3. Pushes the schema using `drizzle-kit` programmatic API or by running the raw `CREATE TABLE` SQL directly (faster for tests)

Test cases to cover:
- `getAllTasks` — empty DB returns `[]`; seeded DB returns tasks ordered by `position` asc
- `createTask` — inserts a row and returns it; auto-assigns `position` as `max + 1`; defaults `status` to `"todo"`
- `updateTask` — updates only provided fields; returns updated task; returns `null` for unknown id
- `deleteTask` — removes the row; returns `true`; returns `false` for unknown id

### Acceptance
- `npx vitest run src/lib/tasks/queries.test.ts` exits with failures (RED — implementation not yet written)
- All test cases described above are present and syntactically valid
- Tests use the in-memory helper — no file system side effects

---

## T-04: DB query functions (implementation — GREEN)
**Status**: [x] done
**Files**: `src/lib/tasks/queries.ts`
**Depends on**: T-03
**Spec coverage**: SC-06, SC-07, SC-08, SC-09

### What
Implement the four query functions so the tests written in T-03 go GREEN:
- `getAllTasks(db?)` — select all rows ordered by `position` asc
- `createTask(input, db?)` — generate a `nanoid` for `id`, compute `position` as `(max position in target status) + 1` (default `0` when column is empty), insert, return the full row
- `updateTask(id, patch, db?)` — update only provided fields plus `updatedAt`; return updated row or `null`
- `deleteTask(id, db?)` — delete by id; return `true` if a row was deleted, `false` otherwise

Each function accepts an optional `db` argument (defaults to the singleton). This is the injection point that makes unit tests work without mocking modules.

### Acceptance
- `npx vitest run src/lib/tasks/queries.test.ts` exits GREEN (all tests pass)
- Functions are the only exports — no route logic bleeds in
- `tsc --noEmit` on `queries.ts` exits clean

---

## T-05: API route tests (write tests first — RED)
**Status**: [x] done
**Files**: `src/app/api/tasks/route.test.ts`, `src/app/api/tasks/[id]/route.test.ts`
**Depends on**: T-02, T-04
**Spec coverage**: SC-06, SC-07, SC-08, SC-09, SC-10

### What
Write Vitest tests for the four route handlers BEFORE the handlers exist (RED phase). Import handlers directly and call them with `new Request(...)`. Inject the in-memory test DB.

Tests per handler:

**GET /api/tasks**
- Empty DB → `200` with `[]`
- Seeded DB → `200` with array ordered by `position`

**POST /api/tasks**
- Valid body `{ title: "Buy milk" }` → `201` with created task (id, status `"todo"`, position `0`)
- Missing `title` → `422` with error body; no row inserted
- Empty `title` → `422`; no row inserted

**PATCH /api/tasks/[id]**
- Valid partial update `{ status: "in_progress" }` → `200` with updated task
- Unknown id → `404` with `{ "error": "Task not found" }`
- Invalid status value → `422` with error body

**DELETE /api/tasks/[id]**
- Existing id → `200` with `{ "success": true }`
- Unknown id → `404` with `{ "error": "Task not found" }`

### Acceptance
- `npx vitest run src/app/api/tasks` exits with failures (RED)
- All test cases listed above are present and compile clean
- Tests do not start a Next.js server — handlers are imported as plain functions

---

## T-06: API route handlers (implementation — GREEN)
**Status**: [x] done
**Files**: `src/app/api/tasks/route.ts`, `src/app/api/tasks/[id]/route.ts`
**Depends on**: T-05
**Spec coverage**: SC-06, SC-07, SC-08, SC-09, SC-10

### What
Implement the four route handlers so the tests from T-05 go GREEN.

`src/app/api/tasks/route.ts`:
- `GET` — call `getAllTasks()`, return `NextResponse.json(tasks)`
- `POST` — parse body, run `parseOrUnprocessable(createTaskSchema, body)`, call `createTask(data)`, return `NextResponse.json(task, { status: 201 })`

`src/app/api/tasks/[id]/route.ts`:
- `PATCH` — parse body, validate with `updateTaskSchema`, call `updateTask(id, data)`, return `404` if `null`
- `DELETE` — call `deleteTask(id)`, return `404` if `false`, `200` with `{ success: true }` otherwise

All error paths return `NextResponse.json({ error: "..." }, { status: N })`. No try/catch wrapping happy paths — let the `parseOrUnprocessable` helper handle validation failures.

### Acceptance
- `npx vitest run src/app/api/tasks` exits GREEN (all tests pass)
- `tsc --noEmit` exits clean
- No business logic in the route files — they delegate entirely to `queries.ts` and `validations.ts`

---

## T-07: Server Action for task creation
**Status**: [x] done
**Files**: `src/actions/tasks.ts`
**Depends on**: T-04
**Spec coverage**: SC-03, SC-07

### What
Implement the `createTaskAction` Server Action used by `AddTaskForm`. This exists alongside the REST `POST /api/tasks` route as a teaching contrast (ADR-3).

The action:
1. Accepts `FormData`
2. Extracts `title` and `description`
3. Validates with `createTaskSchema`
4. Calls `createTask(data)` from `queries.ts`
5. Calls `revalidatePath("/board")` to trigger Server Component re-render
6. Returns `{ task }` on success or `{ error: string }` on failure

Note for students: this is the same DB call as the REST route, but the transport layer is different (Server Action vs HTTP). Both patterns are valid — the choice depends on whether external consumers (AI agents, curl, Postman) need to call the endpoint.

### Acceptance
- `src/actions/tasks.ts` exports `createTaskAction` marked with `"use server"`
- The action validates input and returns a typed result (not `void`)
- `tsc --noEmit` exits clean
- `revalidatePath("/board")` is called on success so the board refreshes

---

## T-08: Board page and shell (Server + Client boundary)
**Status**: [x] done
**Files**: `src/app/board/page.tsx`, `src/components/board/BoardShell.tsx`
**Depends on**: T-04, T-07
**Spec coverage**: SC-01, SC-02, SC-04

### What
Implement the SC/CC boundary that is the core teaching moment of this module.

`src/app/board/page.tsx` (Server Component):
- Import `db` and call `getAllTasks()` directly (no HTTP round-trip)
- Pass the result as a prop to `<BoardShell tasks={tasks} />`
- No `"use client"` directive — this file must remain a Server Component

`src/components/board/BoardShell.tsx` (Client Component):
- `"use client"` at the top
- Accepts `tasks: Task[]` as a prop
- Owns local state: `useState` for the client-side task list
- Groups tasks by `status` into three buckets: `todo`, `in_progress`, `done`
- Renders three `<KanbanColumn>` components, one per bucket
- Renders `<AddTaskForm>` (one per column or a global button — pick one and be consistent)
- Exposes `handleMove(id, newStatus)` and `handleDelete(id)` callbacks that call the API then call `router.refresh()` to sync server state

### Acceptance
- `page.tsx` has no `"use client"` and imports `db` directly
- `BoardShell.tsx` has `"use client"` and never imports from `src/db`
- The board renders with three columns populated from server data (no loading flash)
- `tsc --noEmit` exits clean

---

## T-09: KanbanColumn and TaskCard components
**Status**: [x] done
**Files**: `src/components/board/KanbanColumn.tsx`, `src/components/board/TaskCard.tsx`
**Depends on**: T-08
**Spec coverage**: SC-01, SC-02, SC-04, SC-05

### What
Implement the leaf UI components.

`KanbanColumn.tsx`:
- Accepts `title: string`, `status: TaskStatus`, `tasks: Task[]`, `onMove`, `onDelete` callbacks
- Renders the column header with the status title
- Maps `tasks` to `<TaskCard>` components
- When `tasks.length === 0`, renders a placeholder: "No tasks here yet" styled with `text-text-muted` — must NOT look like a task card (SC-02)
- Drop target for HTML5 drag-and-drop: `onDragOver` prevents default, `onDrop` calls `onMove(draggedId, status)`

`TaskCard.tsx`:
- Accepts a `Task` and `onMove`, `onDelete` callbacks
- Draggable via `draggable` attribute and `onDragStart` storing the task id in `dataTransfer`
- Displays `title` (bold) and `description` (muted, truncated to 2 lines)
- Shows a delete button (trash icon or "×") that appears on hover — NOT on load (SC-11)
- Delete triggers a `window.confirm("Delete this task?")` before calling `onDelete`

### Acceptance
- Empty column shows placeholder, not a card (SC-02)
- Dragging a card and dropping it on a different column fires `onMove` with the correct id and destination status (SC-04)
- Delete button requires hover to be visible and confirm to execute (SC-05, SC-11)
- `tsc --noEmit` exits clean

---

## T-10: AddTaskForm component
**Status**: [x] done
**Files**: `src/components/board/AddTaskForm.tsx`
**Depends on**: T-07, T-09
**Spec coverage**: SC-03

### What
Implement the task creation form as a Client Component backed by the `createTaskAction` Server Action.

The form:
- Renders an input for `title` (required, `minLength={1}`) and a textarea for `description` (optional)
- Accepts a `status` prop so each column can have its own "Add task" button (or pass a default `"todo"`)
- On submit, calls `createTaskAction(formData)` via `useTransition` to get a pending state
- Shows a loading indicator during the transition
- On success: clears the form fields (SC-03)
- On error: displays the error message below the form
- Uses native form validation (`required` attribute) — no third-party form library

### Acceptance
- Form clears after successful submission (SC-03)
- Submitting with an empty title is blocked client-side by native validation
- Loading state is visible during submission (button disabled or spinner shown)
- Error from server action is displayed inline
- `tsc --noEmit` exits clean

---

## T-11: Dark theme — Kanagawa Blur palette
**Status**: [x] done
**Files**: `src/app/globals.css`, `src/app/layout.tsx`
**Depends on**: —
**Spec coverage**: SC-11

### What
Configure the Kanagawa Blur palette as Tailwind 4 CSS custom properties and apply the always-on dark theme.

`globals.css`:
```css
@import "tailwindcss";

@theme inline {
  --color-bg-base:      #1f1f28;
  --color-bg-surface:   #2a2a37;
  --color-bg-card:      #363646;
  --color-text-primary: #dcd7ba;
  --color-text-muted:   #727169;
  --color-accent-blue:  #7e9cd8;
  --color-accent-green: #98bb6c;
  --color-accent-red:   #e46876;
  --color-border:       #54546d;
}
```

Include a comment block explaining that this is the Tailwind 4 way to define custom colors — no `tailwind.config.js` needed, no `var()` in class names, just `bg-bg-base` directly.

`layout.tsx`:
- Add `className="dark"` to `<html>` (always-on dark mode)
- Set `<body>` background to `bg-bg-base` and text to `text-text-primary`
- Include the global font (Inter or Geist — use whichever the scaffolding already imports)

The three-column layout is side-by-side at `md:` and stacks vertically below `md:` via Tailwind responsive utilities in `BoardShell.tsx`.

### Acceptance
- All color variables are defined under `@theme inline` (not `:root`)
- Components use semantic class names like `bg-bg-card`, NOT raw hex or `var(--color-*)`
- `<html>` has `class="dark"` in the rendered HTML
- Board renders correctly at 320px (stacked) and 1024px (three columns side by side) — SC-11

---

## T-12: Playwright E2E spec — full board flow
**Status**: [x] done
**Files**: `tests/board.spec.ts`, `tests/fixtures/board-page.ts`
**Depends on**: T-06, T-08, T-09, T-10, T-11
**Spec coverage**: SC-01, SC-02, SC-03, SC-04, SC-05

### What
Write the end-to-end test that is the final acceptance gate for the MVP. Uses the Page Object Model pattern for maintainability.

`tests/fixtures/board-page.ts` — `BoardPage` POM:
- `goto()` — navigate to `/board`
- `addTask(title, description?)` — fills and submits the AddTaskForm in the Todo column
- `getTaskCard(title)` — returns a locator for the card with that title
- `moveTask(title, direction: "forward" | "back")` — drag the card one column in the given direction
- `deleteTask(title)` — clicks delete and confirms the dialog

`tests/board.spec.ts` — main scenario:
1. Navigate to the board — three columns are visible
2. Create a task "Write the spec" — it appears in the Todo column
3. Move it forward — it appears in In Progress, no longer in Todo
4. Move it forward again — it appears in Done, no longer in In Progress
5. Delete it — it disappears from Done; Done column shows the empty placeholder

Additional scenario:
- Create a task with no title (attempt) — form submission is blocked; no task appears

Playwright config: use `DATABASE_URL=./test.db`; `beforeAll` runs `npx drizzle-kit push` against the test DB; `afterAll` deletes `test.db`. Use `page.waitForResponse('/api/tasks*')` after every mutation instead of fixed timeouts (risk mitigation from proposal).

### Acceptance
- `npx playwright test` passes all scenarios against `npm run dev`
- No hardcoded `page.waitForTimeout()` calls — all waits use response or locator assertions
- POM methods are reusable and hide selectors from the spec file
- Test database is isolated from `local.db` — deleting `test.db` after the run leaves the dev DB intact
