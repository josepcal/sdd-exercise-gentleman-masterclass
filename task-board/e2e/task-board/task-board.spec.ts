import { test, expect } from "@playwright/test";
import { TaskBoardPage } from "./task-board-page";
import { resetDatabase } from "../helpers";

test.describe("Task Board", () => {
  let board: TaskBoardPage;

  test.beforeEach(async ({ page, request }) => {
    await resetDatabase(request);
    board = new TaskBoardPage(page);
    await board.goto();
  });

  test("CP-01: renderiza el board con tres columnas",
    { tag: ["@critical", "@e2e", "@board", "@BOARD-E2E-001"] },
    async () => {
      await expect(board.heading).toBeVisible();
      await expect(board.todoColumn).toBeVisible();
      await expect(board.inProgressColumn).toBeVisible();
      await expect(board.doneColumn).toBeVisible();
    }
  );

  test("CP-02: columnas vacías muestran placeholder",
    { tag: ["@critical", "@e2e", "@board", "@BOARD-E2E-002"] },
    async () => {
      await board.verifyEmptyColumn("todo");
      await board.verifyEmptyColumn("in_progress");
      await board.verifyEmptyColumn("done");
    }
  );

  test("CP-03: crea tarea con título y descripción",
    { tag: ["@critical", "@e2e", "@crud", "@BOARD-E2E-003"] },
    async () => {
      await board.createTask("Tarea E2E", "Creada por Playwright");
      await board.verifyTaskInColumn("Tarea E2E", "todo");
      await board.verifyTaskInColumn("Creada por Playwright", "todo");
    }
  );

  test("CP-04: validación rechaza título vacío",
    { tag: ["@critical", "@e2e", "@validation", "@BOARD-E2E-004"] },
    async () => {
      await board.submitButton.click();
      await expect(board.validationError).toBeVisible();
    }
  );

  test("CP-05: crea tarea solo con título",
    { tag: ["@high", "@e2e", "@crud", "@BOARD-E2E-005"] },
    async () => {
      await board.createTask("Solo título");
      await board.verifyTaskInColumn("Solo título", "todo");
    }
  );

  test("CP-06: mueve tarea de Todo a En Progreso",
    { tag: ["@critical", "@e2e", "@move", "@BOARD-E2E-006"] },
    async () => {
      await board.createTask("Mover derecha");
      await board.verifyTaskInColumn("Mover derecha", "todo");

      await board.moveTaskRight("todo");

      await board.verifyTaskInColumn("Mover derecha", "in_progress");
      await board.verifyTaskNotInColumn("Mover derecha", "todo");
    }
  );

  test("CP-07: mueve tarea Todo → En Progreso → Terminado",
    { tag: ["@critical", "@e2e", "@move", "@BOARD-E2E-007"] },
    async () => {
      await board.createTask("Completar");
      await board.verifyTaskInColumn("Completar", "todo");

      await board.moveTaskRight("todo");
      await board.verifyTaskInColumn("Completar", "in_progress");

      await board.moveTaskRight("in_progress");
      await board.verifyTaskInColumn("Completar", "done");
    }
  );

  test("CP-08: mueve tarea a la izquierda",
    { tag: ["@high", "@e2e", "@move", "@BOARD-E2E-008"] },
    async () => {
      await board.createTask("Regresar");

      await board.moveTaskRight("todo");
      await board.verifyTaskInColumn("Regresar", "in_progress");

      await board.moveTaskLeft("in_progress");
      await board.verifyTaskInColumn("Regresar", "todo");
    }
  );

  test("CP-09: elimina una tarea",
    { tag: ["@critical", "@e2e", "@crud", "@BOARD-E2E-009"] },
    async () => {
      await board.createTask("Para borrar");
      await board.verifyTaskInColumn("Para borrar", "todo");

      await board.deleteTask("todo");

      await board.verifyTaskNotInColumn("Para borrar", "todo");
    }
  );

  test("CP-10: tareas persisten después de recargar",
    { tag: ["@critical", "@e2e", "@persistence", "@BOARD-E2E-010"] },
    async () => {
      await board.createTask("Persistente");
      await board.verifyTaskInColumn("Persistente", "todo");

      await board.reload();

      await board.verifyTaskInColumn("Persistente", "todo");
    }
  );

  test("CP-11: múltiples tareas mantienen orden",
    { tag: ["@high", "@e2e", "@board", "@BOARD-E2E-011"] },
    async () => {
      await board.createTask("Primera");
      await board.verifyTaskInColumn("Primera", "todo");

      await board.createTask("Segunda");
      await board.verifyTaskInColumn("Segunda", "todo");

      await board.verifyCardCount("todo", 2);
    }
  );

  test("CP-12: formulario se limpia después de crear tarea",
    { tag: ["@high", "@e2e", "@form", "@BOARD-E2E-012"] },
    async () => {
      await board.createTask("Limpiar form");
      await board.verifyTaskInColumn("Limpiar form", "todo");
      await board.verifyFormCleared();
    }
  );
});
