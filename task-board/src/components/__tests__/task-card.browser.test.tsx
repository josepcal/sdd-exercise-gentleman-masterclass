import { describe, it, expect, vi } from "vitest";
import { render } from "vitest-browser-react";
import { page } from "vitest/browser";
import { TaskCard } from "@/components/task-card";
import type { Task } from "@/db/schema";

const mockTask: Task = {
  id: 1,
  title: "Test task",
  description: "A test description",
  status: "todo",
  position: 0,
  createdAt: "2026-04-06 12:00:00",
  updatedAt: "2026-04-06 12:00:00",
};

describe("TaskCard", () => {
  it("renders task title and description", async () => {
    render(
      <TaskCard
        task={mockTask}
        accentColor="var(--blue)"
        onDelete={vi.fn()}
        onMove={vi.fn()}
      />
    );

    await expect.element(page.getByText("Test task")).toBeVisible();
    await expect.element(page.getByText("A test description")).toBeVisible();
  });

  it("renders status badge", async () => {
    render(
      <TaskCard
        task={mockTask}
        accentColor="var(--blue)"
        onDelete={vi.fn()}
        onMove={vi.fn()}
      />
    );

    await expect.element(page.getByText("Por Hacer")).toBeVisible();
  });

  it("calls onDelete when delete button is clicked after hover", async () => {
    const onDelete = vi.fn();
    render(
      <TaskCard
        task={mockTask}
        accentColor="var(--blue)"
        onDelete={onDelete}
        onMove={vi.fn()}
      />
    );

    // Hover over the card to reveal actions
    await page.getByText("Test task").hover();
    // Click the delete button (title="Eliminar tarea")
    await page.getByTitle("Eliminar tarea").click();

    expect(onDelete).toHaveBeenCalledWith(1);
  });
});
