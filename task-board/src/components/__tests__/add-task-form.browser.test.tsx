import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "vitest-browser-react";
import { page } from "vitest/browser";
import { AddTaskForm } from "@/components/add-task-form";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ id: 1, title: "Test", status: "todo", position: 0 }),
  }));
});

describe("AddTaskForm", () => {
  it("renders the form with title input and submit button", async () => {
    render(<AddTaskForm />);

    await expect.element(page.getByPlaceholder("Título de la tarea...")).toBeVisible();
    await expect.element(page.getByText("+ Agregar")).toBeVisible();
  });

  it("shows error when submitting empty title", async () => {
    render(<AddTaskForm />);

    await page.getByText("+ Agregar").click();

    await expect.element(page.getByText("El título es requerido")).toBeVisible();
  });

  it("clears form after successful submission", async () => {
    render(<AddTaskForm />);

    const titleInput = page.getByPlaceholder("Título de la tarea...");
    await titleInput.fill("Nueva tarea de test");
    await page.getByText("+ Agregar").click();

    await expect.element(titleInput).toHaveValue("");
  });
});
