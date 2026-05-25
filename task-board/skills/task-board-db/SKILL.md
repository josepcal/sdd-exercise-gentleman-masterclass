---
name: task-board-db
description: >
  Database patterns for Task Board — Drizzle ORM, better-sqlite3, synchronous queries, schema conventions.
  Trigger: When editing files in src/db/ or src/lib/queries.ts, adding tables, or modifying database operations.
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "1.0"
---

## When to Use

- Adding or modifying database tables in `src/db/schema.ts`
- Writing query functions in `src/lib/queries.ts`
- Configuring database connection or migrations

## Critical Patterns

### Schema definition with Drizzle

```tsx
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const tasks = sqliteTable("tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  description: text("description").default(""),
  status: text("status").notNull().default("todo"),
  position: integer("position").notNull().default(0),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").default(sql`CURRENT_TIMESTAMP`),
});

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
```

### better-sqlite3 is SYNCHRONOUS

```tsx
// Correct — no async, no await
export function getAllTasks(): Task[] {
  return db.select().from(tasks).orderBy(asc(tasks.position)).all();
}

// WRONG — don't do this
export async function getAllTasks(): Promise<Task[]> {
  return await db.select()...  // unnecessary async
}
```

### Auto-create tables in db/index.ts

```tsx
const client = new Database(path.resolve(process.cwd(), "sqlite.db"));

client.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    ...
  )
`);

export const db = drizzle(client, { schema });
```

No need to run `db:push` — the table is created on first import.

### Query conventions

| Pattern | Example |
|---------|---------|
| Get all | `db.select().from(tasks).orderBy(asc(tasks.position)).all()` |
| Get one | `db.select().from(tasks).where(eq(tasks.id, id)).get()` |
| Insert + return | `db.insert(tasks).values(data).returning().get()` |
| Update + return | `db.update(tasks).set(data).where(eq(tasks.id, id)).returning().get()` |
| Delete | `db.delete(tasks).where(eq(tasks.id, id)).run()` |

### Position auto-assignment

New tasks get `max(position) + 1` within their target column:

```tsx
const result = db
  .select({ maxPosition: max(tasks.position) })
  .from(tasks)
  .where(eq(tasks.status, "todo"))
  .get();
const nextPosition = (result?.maxPosition ?? -1) + 1;
```

### updatedAt on mutations

Set manually — SQLite triggers aren't configured:

```tsx
const now = new Date().toISOString().replace("T", " ").substring(0, 19);
db.update(tasks).set({ ...data, updatedAt: now }).where(eq(tasks.id, id));
```

## File Structure

```
src/db/
├── schema.ts    ← Table definitions + inferred types
└── index.ts     ← better-sqlite3 client + auto-create
src/lib/
├── queries.ts   ← All DB operations (getAllTasks, createTask, etc.)
└── validations.ts ← Zod schemas (shared with API routes)
```

## Commands

```bash
npm run db:push      # Push schema changes (not needed — auto-creates)
npm run db:generate  # Generate migration files
```
