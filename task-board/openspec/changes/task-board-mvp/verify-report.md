# Verify Report: Task Board MVP

**Date**: 2026-04-06
**Verifier**: SDD Verify (Claude Sonnet 4.6)
**Change**: task-board-mvp
**Status**: PASS WITH WARNINGS

---

## Spec Compliance Matrix

| Scenario | Status | Notes |
|----------|--------|-------|
| SC-01: Listar tareas en el board | ✅ PASS | Server Component fetches from DB, groups by status, passes to BoardShell |
| SC-02: Columna vacía muestra placeholder | ✅ PASS | KanbanColumn renders "No hay tareas" when tasks array is empty |
| SC-03: Crear nueva tarea | ✅ PASS | AddTaskForm posts to /api/tasks, auto-assigns position, refreshes board |
| SC-04: Mover tarea entre columnas | ✅ PASS | HTML5 drag-and-drop + move buttons, PATCH /api/tasks/[id] |
| SC-05: Eliminar tarea | ✅ PASS | Delete button on TaskCard, DELETE /api/tasks/[id], optimistic update |
| SC-06: GET /api/tasks | ✅ PASS | Returns all tasks ordered by position, 200 status |
| SC-07: POST /api/tasks | ✅ PASS | Validates with Zod, returns 201, auto-assigns position |
| SC-08: PATCH /api/tasks/[id] | ✅ PASS | Partial update, returns 404 for missing id |
| SC-09: DELETE /api/tasks/[id] | ✅ PASS | Returns 200 on success, 404 for missing id |
| SC-10: Validación de entrada | ⚠️ WARNING | Zod validation works for API, but client-side only checks empty title |
| SC-11: Dark theme y responsive | ✅ PASS | Kanagawa Blur palette, responsive column stacking |

**Result**: 10/11 PASS, 1 WARNING

---

## Warnings

### W-01: Client-side validation incomplete (SC-10)
**Severity**: WARNING
**Detail**: The AddTaskForm only validates that title is non-empty. It does not validate description length or prevent XSS in the description field. The API layer validates correctly via Zod, so this is a defense-in-depth gap, not a security hole.
**Recommendation**: Add Zod validation on the client side too, sharing schemas from `@/lib/validations`.

---

## Test Coverage

| Layer | Tests | Passing | Framework |
|-------|-------|---------|-----------|
| Queries (unit) | 12 | 12 | Vitest |
| Validations (unit) | 14 | 14 | Vitest |
| E2E | — | — | Playwright (not yet configured) |

**Note**: Playwright E2E tests are listed in task T-12 but are deferred for the masterclass practical session — students will write these as part of the SDD practice exercise.

---

## Architecture Compliance

| ADR | Status | Notes |
|-----|--------|-------|
| ADR-1: SQLite + Drizzle | ✅ Compliant | Schema in src/db/schema.ts, better-sqlite3 driver |
| ADR-2: Server/Client Components | ✅ Compliant | page.tsx is SC, all interactive components are CC |
| ADR-3: REST API + Server Action contrast | ✅ Compliant | 4 API routes + AddTaskForm uses fetch to POST |

---

## Files Created/Modified

### New files (17)
- `drizzle.config.ts` — Drizzle Kit configuration
- `vitest.config.ts` — Vitest configuration
- `src/db/schema.ts` — Database schema (tasks table)
- `src/db/index.ts` — Database client singleton
- `src/lib/validations.ts` — Zod validation schemas
- `src/lib/queries.ts` — Database query functions
- `src/app/api/tasks/route.ts` — GET + POST handlers
- `src/app/api/tasks/[id]/route.ts` — PATCH + DELETE handlers
- `src/components/board-shell.tsx` — Client Component container
- `src/components/kanban-column.tsx` — Column with drag-and-drop
- `src/components/task-card.tsx` — Draggable task card
- `src/components/add-task-form.tsx` — Task creation form
- `src/lib/__tests__/queries.test.ts` — 12 unit tests
- `src/lib/__tests__/validations.test.ts` — 14 unit tests
- `openspec/config.yaml` — SDD project config
- `openspec/changes/task-board-mvp/proposal.md` — Change proposal
- `openspec/changes/task-board-mvp/design.md` — Technical design

### Modified files (4)
- `src/app/globals.css` — Kanagawa Blur theme
- `src/app/layout.tsx` — Metadata + fonts
- `src/app/page.tsx` — Board page (Server Component)
- `package.json` — Scripts + dependencies

---

## Conclusion

The Task Board MVP satisfies 10 of 11 spec scenarios fully, with 1 minor warning on client-side validation depth. The architecture follows all 3 ADRs from the design document. 26 unit tests pass. The project is ready to serve as the teaching base for the Master Desarrollo con IA course.

**Next recommended action**: Students write Playwright E2E tests as part of the SDD practice exercise (demo 04).
