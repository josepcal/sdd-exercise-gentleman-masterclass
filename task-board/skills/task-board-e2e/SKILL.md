---
name: task-board-e2e
description: >
  E2E testing patterns for Task Board — Playwright, Page Object Model, test isolation, tags, documentation.
  Trigger: When writing E2E tests, editing files in e2e/, or working with Playwright configuration.
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "1.0"
---

## When to Use

- Writing or editing E2E tests in `e2e/`
- Adding new user flows or critical path tests
- Configuring Playwright
- Creating Page Objects for new pages

## File Structure

```
e2e/
├── base-page.ts                    ← Parent class for ALL pages
├── helpers.ts                      ← resetDatabase(), shared utilities
└── task-board/
    ├── task-board-page.ts          ← Page Object Model
    ├── task-board.spec.ts          ← ALL task-board tests (one file)
    └── task-board.md               ← Test documentation
```

**Rules:**
- ONE spec file per page/feature — no splitting by scenario type
- ONE page object per page — reuse across tests
- ALL pages extend `BasePage`
- Documentation `.md` alongside the spec

## Page Object Pattern

```ts
import { Locator, Page, expect } from "@playwright/test";
import { BasePage } from "../base-page";

export class TaskBoardPage extends BasePage {
  readonly heading: Locator;
  readonly titleInput: Locator;
  readonly submitButton: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole("heading", { name: "Task Board" });
    this.titleInput = page.getByPlaceholder("Título de la tarea...");
    this.submitButton = page.getByRole("button", { name: /agregar/i });
  }

  async goto(): Promise<void> {
    await super.goto("/");
  }

  async createTask(title: string, description?: string): Promise<void> {
    await this.titleInput.fill(title);
    if (description) {
      await this.descriptionInput.fill(description);
    }
    await this.submitButton.click();
  }

  async verifyTaskInColumn(title: string, status: string): Promise<void> {
    await expect(this.column(status).getByText(title)).toBeVisible({ timeout: 5000 });
  }
}
```

### What goes in Page Object vs spec
- **Page Object**: locators, actions (createTask, moveTask, deleteTask), assertions (verifyTaskInColumn)
- **Spec**: test flow, tag metadata, describe/test structure

## Selector Priority (REQUIRED)

```ts
// 1. BEST — getByRole for interactive elements
page.getByRole("button", { name: "Submit" });
page.getByRole("heading", { name: "Task Board" });

// 2. BEST — getByLabel / getByPlaceholder for form controls
page.getByPlaceholder("Título de la tarea...");

// 3. SPARINGLY — getByText for static content
page.getByText("No hay tareas");

// 4. LAST RESORT — locator with data attributes
page.locator("[data-status='todo']");
page.locator("[title='Eliminar tarea']");
```

NEVER use class selectors (`.btn-primary`) or IDs (`#email`).

## Test Isolation (CRITICAL)

Tests share a single SQLite DB. Reset before EACH test:

```ts
import { resetDatabase } from "../helpers";

test.beforeEach(async ({ page, request }) => {
  await resetDatabase(request);  // POST /api/tasks/reset
  board = new TaskBoardPage(page);
  await board.goto();
});
```

The reset endpoint (`/api/tasks/reset`) deletes all tasks. Without this, tests pollute each other.

## Sequential Execution

```ts
// playwright.config.ts
fullyParallel: false,
workers: 1,
```

Required because all tests share the same SQLite file. Parallel execution causes race conditions.

## Tags (REQUIRED on every test)

```ts
test("CP-01: renderiza el board",
  { tag: ["@critical", "@e2e", "@board", "@BOARD-E2E-001"] },
  async () => { ... }
);
```

| Tag | Purpose | Values |
|-----|---------|--------|
| Priority | Filter by importance | `@critical`, `@high`, `@medium` |
| Type | Always present | `@e2e` |
| Feature | Group by area | `@board`, `@crud`, `@move`, `@validation`, `@form`, `@persistence` |
| ID | Unique test identifier | `@BOARD-E2E-001` through `@BOARD-E2E-012` |

Run by tag: `npx playwright test --grep "@critical"`

## Test Naming Convention

```
CP-{NN}: {verbo en español} {qué}
```

- `CP-01: renderiza el board con tres columnas`
- `CP-06: mueve tarea de Todo a En Progreso`
- `CP-09: elimina una tarea`

CP = Critical Path. Numbered sequentially.

## Hover-to-reveal Pattern

Task action buttons are hidden until hover. The Page Object handles this:

```ts
async moveTaskRight(status: string): Promise<void> {
  const card = this.cardInColumn(status);
  await card.hover();                                    // reveal buttons
  await card.locator("[title='Mover a la derecha']").click();
}

async deleteTask(status: string): Promise<void> {
  const card = this.cardInColumn(status);
  await card.hover();
  await card.locator("[title='Eliminar tarea']").click();
}
```

Buttons are found by `title` attribute — NOT by text content (which is just icons like "✕", "→").

## Documentation Format (task-board.md)

Each test case documented as:

```markdown
## Test Case: `BOARD-E2E-001` - Título del test

**Priority:** `critical`
**Tags:** @critical, @e2e, @board
**Preconditions:** DB vacía

### Flow Steps:
1. Paso 1
2. Paso 2

### Expected Result:
- Resultado esperado
```

## Critical Path Coverage (100% target)

| Area | Tests | Status |
|------|-------|--------|
| Board render | CP-01, CP-02 | Columnas + placeholders |
| Create | CP-03, CP-04, CP-05 | Con desc, validación, solo título |
| Move | CP-06, CP-07, CP-08 | Derecha, full flow, izquierda |
| Delete | CP-09 | Eliminar tarea |
| Persistence | CP-10 | Sobrevive reload |
| Order | CP-11 | Múltiples tareas en columna |
| Form UX | CP-12 | Form se limpia post-submit |

## Commands

```bash
npx playwright test                         # Run all 12 tests
npx playwright test --grep "@critical"      # Only critical (7 tests)
npx playwright test --grep "CP-06"          # Single test
npx playwright test --ui                    # Interactive UI
npx playwright test --debug                 # Debug mode
npx playwright test --reporter=html         # HTML report
```
