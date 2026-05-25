import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/db/schema";
import { getAllTasks, getTaskById, createTask, updateTask, deleteTask } from "@/lib/queries";

const TABLE_SQL = `
  CREATE TABLE tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'todo',
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
`;

function createTestDb() {
  const client = new Database(":memory:");
  client.exec(TABLE_SQL);
  return drizzle(client, { schema });
}

describe("getAllTasks", () => {
  let db: ReturnType<typeof createTestDb>;
  beforeEach(() => { db = createTestDb(); });

  it("returns empty array when no tasks", () => {
    expect(getAllTasks(db)).toEqual([]);
  });

  it("returns tasks ordered by position", () => {
    createTask({ title: "First" }, db);
    createTask({ title: "Second" }, db);
    const all = getAllTasks(db);
    expect(all).toHaveLength(2);
    expect(all[0].position).toBeLessThan(all[1].position);
  });
});

describe("getTaskById", () => {
  let db: ReturnType<typeof createTestDb>;
  beforeEach(() => { db = createTestDb(); });

  it("returns task by id", () => {
    const task = createTask({ title: "Find me" }, db);
    expect(getTaskById(task.id, db)?.title).toBe("Find me");
  });

  it("returns undefined for non-existent id", () => {
    expect(getTaskById(999, db)).toBeUndefined();
  });
});

describe("createTask", () => {
  let db: ReturnType<typeof createTestDb>;
  beforeEach(() => { db = createTestDb(); });

  it("creates task with title and defaults", () => {
    const task = createTask({ title: "Test task" }, db);
    expect(task.title).toBe("Test task");
    expect(task.status).toBe("todo");
    expect(task.description).toBe("");
    expect(task.id).toBeTypeOf("number");
  });

  it("auto-assigns position as max + 1", () => {
    const t1 = createTask({ title: "A" }, db);
    const t2 = createTask({ title: "B" }, db);
    expect(t2.position).toBe(t1.position + 1);
  });

  it("creates task with description", () => {
    const task = createTask({ title: "X", description: "desc" }, db);
    expect(task.description).toBe("desc");
  });

  it("starts position at 0 for first task", () => {
    const task = createTask({ title: "First" }, db);
    expect(task.position).toBe(0);
  });
});

describe("updateTask", () => {
  let db: ReturnType<typeof createTestDb>;
  beforeEach(() => { db = createTestDb(); });

  it("updates title", () => {
    const task = createTask({ title: "Original" }, db);
    const updated = updateTask(task.id, { title: "Updated" }, db);
    expect(updated?.title).toBe("Updated");
  });

  it("updates status", () => {
    const task = createTask({ title: "A" }, db);
    const updated = updateTask(task.id, { status: "in_progress" }, db);
    expect(updated?.status).toBe("in_progress");
  });

  it("updates position", () => {
    const task = createTask({ title: "A" }, db);
    const updated = updateTask(task.id, { position: 5 }, db);
    expect(updated?.position).toBe(5);
  });

  it("sets updatedAt on mutation", () => {
    const task = createTask({ title: "A" }, db);
    const updated = updateTask(task.id, { title: "B" }, db);
    expect(updated?.updatedAt).toBeDefined();
    expect(updated?.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it("returns undefined for non-existent id", () => {
    expect(updateTask(9999, { title: "X" }, db)).toBeUndefined();
  });

  it("does not change untouched fields", () => {
    const task = createTask({ title: "Keep", description: "keep me" }, db);
    const updated = updateTask(task.id, { status: "done" }, db);
    expect(updated?.title).toBe("Keep");
    expect(updated?.description).toBe("keep me");
  });
});

describe("deleteTask", () => {
  let db: ReturnType<typeof createTestDb>;
  beforeEach(() => { db = createTestDb(); });

  it("deletes existing task and returns true", () => {
    const task = createTask({ title: "To delete" }, db);
    expect(deleteTask(task.id, db)).toBe(true);
    expect(getTaskById(task.id, db)).toBeUndefined();
  });

  it("returns false for non-existent task", () => {
    expect(deleteTask(9999, db)).toBe(false);
  });

  it("does not affect other tasks", () => {
    const t1 = createTask({ title: "Keep" }, db);
    const t2 = createTask({ title: "Delete" }, db);
    deleteTask(t2.id, db);
    expect(getTaskById(t1.id, db)).toBeDefined();
    expect(getAllTasks(db)).toHaveLength(1);
  });
});
