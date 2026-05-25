import { describe, it, expect, beforeEach, vi } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/db/schema";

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

let testDb: ReturnType<typeof createTestDb>;

// Mock the db module to use our test db
vi.mock("@/db/index", () => ({
  get db() { return testDb; },
}));

// Import AFTER mock
const { GET, POST } = await import("@/app/api/tasks/route");
const { PATCH, DELETE, GET: GET_BY_ID } = await import("@/app/api/tasks/[id]/route");

function makeRequest(body: unknown): Request {
  return new Request("http://localhost/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function makePatchRequest(body: unknown): Request {
  return new Request("http://localhost/api/tasks/1", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function makeContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

beforeEach(() => {
  testDb = createTestDb();
});

describe("GET /api/tasks", () => {
  it("returns empty array when no tasks", async () => {
    const res = GET();
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data).toEqual([]);
  });

  it("returns all tasks after creating some", async () => {
    await POST(makeRequest({ title: "Task 1" }) as any);
    await POST(makeRequest({ title: "Task 2" }) as any);

    const res = GET();
    const data = await res.json();
    expect(data).toHaveLength(2);
  });
});

describe("POST /api/tasks", () => {
  it("creates task and returns 201", async () => {
    const res = await POST(makeRequest({ title: "New task", description: "Desc" }) as any);
    const data = await res.json();

    expect(res.status).toBe(201);
    expect(data.title).toBe("New task");
    expect(data.description).toBe("Desc");
    expect(data.status).toBe("todo");
    expect(data.id).toBeTypeOf("number");
  });

  it("returns 422 for missing title", async () => {
    const res = await POST(makeRequest({}) as any);
    expect(res.status).toBe(422);
  });

  it("returns 422 for empty title", async () => {
    const res = await POST(makeRequest({ title: "" }) as any);
    expect(res.status).toBe(422);
  });

  it("auto-assigns position", async () => {
    const res1 = await POST(makeRequest({ title: "First" }) as any);
    const res2 = await POST(makeRequest({ title: "Second" }) as any);
    const t1 = await res1.json();
    const t2 = await res2.json();

    expect(t1.position).toBe(0);
    expect(t2.position).toBe(1);
  });
});

describe("GET /api/tasks/[id]", () => {
  it("returns task by id", async () => {
    const createRes = await POST(makeRequest({ title: "Find me" }) as any);
    const created = await createRes.json();

    const res = await GET_BY_ID(new Request("http://localhost") as any, makeContext(String(created.id)));
    const data = await res.json();
    expect(data.title).toBe("Find me");
  });

  it("returns 404 for non-existent id", async () => {
    const res = await GET_BY_ID(new Request("http://localhost") as any, makeContext("999"));
    expect(res.status).toBe(404);
  });

  it("returns 400 for invalid id", async () => {
    const res = await GET_BY_ID(new Request("http://localhost") as any, makeContext("abc"));
    expect(res.status).toBe(400);
  });
});

describe("PATCH /api/tasks/[id]", () => {
  it("updates task status", async () => {
    const createRes = await POST(makeRequest({ title: "Move me" }) as any);
    const created = await createRes.json();

    const res = await PATCH(
      makePatchRequest({ status: "in_progress" }) as any,
      makeContext(String(created.id))
    );
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.status).toBe("in_progress");
  });

  it("partial update preserves other fields", async () => {
    const createRes = await POST(makeRequest({ title: "Original", description: "Keep" }) as any);
    const created = await createRes.json();

    const res = await PATCH(
      makePatchRequest({ title: "Changed" }) as any,
      makeContext(String(created.id))
    );
    const data = await res.json();

    expect(data.title).toBe("Changed");
    expect(data.description).toBe("Keep");
  });

  it("returns 404 for non-existent id", async () => {
    const res = await PATCH(makePatchRequest({ title: "Ghost" }) as any, makeContext("999"));
    expect(res.status).toBe(404);
  });

  it("returns 400 for invalid id", async () => {
    const res = await PATCH(makePatchRequest({ title: "X" }) as any, makeContext("abc"));
    expect(res.status).toBe(400);
  });

  it("returns 422 for invalid status", async () => {
    const createRes = await POST(makeRequest({ title: "Test" }) as any);
    const created = await createRes.json();

    const res = await PATCH(
      makePatchRequest({ status: "invalid" }) as any,
      makeContext(String(created.id))
    );
    expect(res.status).toBe(422);
  });
});

describe("DELETE /api/tasks/[id]", () => {
  it("deletes task and returns success", async () => {
    const createRes = await POST(makeRequest({ title: "Delete me" }) as any);
    const created = await createRes.json();

    const res = await DELETE(new Request("http://localhost") as any, makeContext(String(created.id)));
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
  });

  it("returns 404 for non-existent id", async () => {
    const res = await DELETE(new Request("http://localhost") as any, makeContext("999"));
    expect(res.status).toBe(404);
  });

  it("returns 400 for invalid id", async () => {
    const res = await DELETE(new Request("http://localhost") as any, makeContext("abc"));
    expect(res.status).toBe(400);
  });

  it("actually removes from database", async () => {
    const createRes = await POST(makeRequest({ title: "Gone" }) as any);
    const created = await createRes.json();

    await DELETE(new Request("http://localhost") as any, makeContext(String(created.id)));

    const getRes = await GET_BY_ID(new Request("http://localhost") as any, makeContext(String(created.id)));
    expect(getRes.status).toBe(404);
  });
});
