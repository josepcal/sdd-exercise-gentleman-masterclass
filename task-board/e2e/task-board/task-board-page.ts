import { Locator, Page, expect } from "@playwright/test";
import { BasePage } from "../base-page";

export class TaskBoardPage extends BasePage {
  readonly heading: Locator;
  readonly titleInput: Locator;
  readonly descriptionInput: Locator;
  readonly submitButton: Locator;
  readonly validationError: Locator;

  readonly todoColumn: Locator;
  readonly inProgressColumn: Locator;
  readonly doneColumn: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole("heading", { name: "Task Board" });
    this.titleInput = page.getByPlaceholder("Título de la tarea...");
    this.descriptionInput = page.getByPlaceholder("Descripción (opcional)...");
    this.submitButton = page.getByRole("button", { name: /agregar/i });
    this.validationError = page.getByText("El título es requerido");

    this.todoColumn = page.locator("[data-status='todo']");
    this.inProgressColumn = page.locator("[data-status='in_progress']");
    this.doneColumn = page.locator("[data-status='done']");
  }

  async goto(): Promise<void> {
    await super.goto("/");
  }

  column(status: "todo" | "in_progress" | "done"): Locator {
    return this.page.locator(`[data-status='${status}']`);
  }

  async createTask(title: string, description?: string): Promise<void> {
    await this.titleInput.fill(title);
    if (description) {
      await this.descriptionInput.fill(description);
    }
    await this.submitButton.click();
  }

  async verifyTaskInColumn(title: string, status: "todo" | "in_progress" | "done"): Promise<void> {
    await expect(this.column(status).getByText(title)).toBeVisible({ timeout: 5000 });
  }

  async verifyTaskNotInColumn(title: string, status: "todo" | "in_progress" | "done"): Promise<void> {
    await expect(this.column(status).getByText(title)).not.toBeVisible({ timeout: 5000 });
  }

  cardInColumn(status: "todo" | "in_progress" | "done"): Locator {
    return this.column(status).locator("[draggable='true']").first();
  }

  async moveTaskRight(status: "todo" | "in_progress" | "done"): Promise<void> {
    const card = this.cardInColumn(status);
    await card.hover();
    await card.locator("[title='Mover a la derecha']").click();
  }

  async moveTaskLeft(status: "todo" | "in_progress" | "done"): Promise<void> {
    const card = this.cardInColumn(status);
    await card.hover();
    await card.locator("[title='Mover a la izquierda']").click();
  }

  async deleteTask(status: "todo" | "in_progress" | "done"): Promise<void> {
    const card = this.cardInColumn(status);
    await card.hover();
    await card.locator("[title='Eliminar tarea']").click();
  }

  async verifyEmptyColumn(status: "todo" | "in_progress" | "done"): Promise<void> {
    await expect(this.column(status).getByText("No hay tareas")).toBeVisible();
  }

  async verifyCardCount(status: "todo" | "in_progress" | "done", count: number): Promise<void> {
    await expect(this.column(status).locator("[draggable='true']")).toHaveCount(count);
  }

  async verifyFormCleared(): Promise<void> {
    await expect(this.titleInput).toHaveValue("");
  }
}
