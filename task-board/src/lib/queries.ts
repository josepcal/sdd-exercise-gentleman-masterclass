import { eq, asc, max } from "drizzle-orm";
import { db as defaultDb } from "@/db/index";
import { tasks } from "@/db/schema";
import type { Task, NewTask } from "@/db/schema";
import type { CreateTaskInput, UpdateTaskInput } from "@/lib/validations";

type Db = typeof defaultDb;

export function getAllTasks(db: Db = defaultDb): Task[] {
  return db.select().from(tasks).orderBy(asc(tasks.position)).all();
}

export function getTaskById(id: number, db: Db = defaultDb): Task | undefined {
  return db.select().from(tasks).where(eq(tasks.id, id)).get();
}

export function createTask(data: CreateTaskInput, db: Db = defaultDb): Task {
  const result = db
    .select({ maxPosition: max(tasks.position) })
    .from(tasks)
    .where(eq(tasks.status, "todo"))
    .get();

  const nextPosition = (result?.maxPosition ?? -1) + 1;

  const newTask: NewTask = {
    title: data.title,
    description: data.description ?? "",
    status: "todo",
    position: nextPosition,
  };

  return db.insert(tasks).values(newTask).returning().get();
}

export function updateTask(id: number, data: UpdateTaskInput, db: Db = defaultDb): Task | undefined {
  const existing = getTaskById(id, db);
  if (!existing) return undefined;

  const now = new Date().toISOString().replace("T", " ").substring(0, 19);

  return db
    .update(tasks)
    .set({ ...data, updatedAt: now })
    .where(eq(tasks.id, id))
    .returning()
    .get();
}

export function deleteTask(id: number, db: Db = defaultDb): boolean {
  const existing = getTaskById(id, db);
  if (!existing) return false;

  db.delete(tasks).where(eq(tasks.id, id)).run();
  return true;
}
