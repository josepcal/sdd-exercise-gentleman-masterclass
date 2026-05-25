import { http, HttpResponse } from "msw";
import type { Task } from "@/db/schema";

let nextId = 1;
let mockTasks: Task[] = [];

export function resetMockTasks(initial: Task[] = []) {
  mockTasks = [...initial];
  nextId = initial.length > 0 ? Math.max(...initial.map((t) => t.id)) + 1 : 1;
}

export function getMockTasks() {
  return mockTasks;
}

export const handlers = [
  http.get("/api/tasks", () => {
    return HttpResponse.json(mockTasks);
  }),

  http.post("/api/tasks", async ({ request }) => {
    const body = (await request.json()) as { title: string; description?: string };

    if (!body.title?.trim()) {
      return HttpResponse.json({ error: "Title is required" }, { status: 422 });
    }

    const task: Task = {
      id: nextId++,
      title: body.title,
      description: body.description ?? "",
      status: "todo",
      position: mockTasks.filter((t) => t.status === "todo").length,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    mockTasks.push(task);
    return HttpResponse.json(task, { status: 201 });
  }),

  http.patch("/api/tasks/:id", async ({ params, request }) => {
    const id = Number(params.id);
    const body = (await request.json()) as Partial<Task>;
    const index = mockTasks.findIndex((t) => t.id === id);

    if (index === -1) {
      return HttpResponse.json({ error: "Not found" }, { status: 404 });
    }

    mockTasks[index] = { ...mockTasks[index], ...body, updatedAt: new Date().toISOString() };
    return HttpResponse.json(mockTasks[index]);
  }),

  http.delete("/api/tasks/:id", ({ params }) => {
    const id = Number(params.id);
    const index = mockTasks.findIndex((t) => t.id === id);

    if (index === -1) {
      return HttpResponse.json({ error: "Not found" }, { status: 404 });
    }

    mockTasks.splice(index, 1);
    return HttpResponse.json({ success: true });
  }),
];
