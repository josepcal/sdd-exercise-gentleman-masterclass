import { describe, it, expect, vi } from "vitest";
import { render } from "vitest-browser-react";
import { page } from "vitest/browser";
import { KanbanColumn } from "@/components/kanban-column";
import type { Task } from "@/db/schema";

const todoTasks: Task[] = [
  {
    id: 1,
    title: "First task",
    description: "Desc 1",
    status: "todo",
    position: 0,
    createdAt: "2026-04-06",
    updatedAt: "2026-04-06",
  },
  {
    id: 2,
    title: "Second task",
    description: "",
    status: "todo",
    position: 1,
    createdAt: "2026-04-06",
    updatedAt: "2026-04-06",
  },
];

describe("KanbanColumn", () => {
  it("renders column title with task count", async () => {
    render(
      <KanbanColumn
        title="Por Hacer"
        icon="📋"
        status="todo"
        tasks={todoTasks}
        accentColor="var(--blue)"
        onMove={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    await expect.element(page.getByRole("heading", { name: "Por Hacer" })).toBeVisible();
  });

  it("renders all task cards", async () => {
    render(
      <KanbanColumn
        title="Por Hacer"
        icon="📋"
        status="todo"
        tasks={todoTasks}
        accentColor="var(--blue)"
        onMove={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    await expect.element(page.getByText("First task")).toBeVisible();
    await expect.element(page.getByText("Second task")).toBeVisible();
  });

  it("shows empty state when no tasks", async () => {
    render(
      <KanbanColumn
        title="Terminado"
        icon="✅"
        status="done"
        tasks={[]}
        accentColor="var(--green)"
        onMove={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    await expect.element(page.getByText(/no hay tareas/i)).toBeVisible();
  });
});
