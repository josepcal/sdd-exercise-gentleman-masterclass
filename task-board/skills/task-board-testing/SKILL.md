---
name: task-board-testing
description: >
  Unit and integration testing patterns for Task Board — Vitest, in-memory SQLite, DB injection, MSW handlers, Vitest Browser Mode.
  Trigger: When writing unit tests, integration tests, editing __tests__/ files, or working with test configuration.
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "2.0"
---

## When to Use

- Writing or editing tests in `src/**/__tests__/`
- Adding a new feature (write test FIRST — Strict TDD)
- Configuring Vitest or MSW
- Debugging test failures

## Strict TDD Workflow

1. **RED** — Write a failing test for the new behavior
2. **GREEN** — Write the minimum code to make it pass
3. **REFACTOR** — Clean up without changing behavior

NEVER write implementation before the test exists.

## Test Architecture

| Layer | Location | Framework | Runs in |
|-------|----------|-----------|---------|
| Queries (unit) | `src/lib/__tests__/queries.test.ts` | Vitest | Node |
| Validations (unit) | `src/lib/__tests__/validations.test.ts` | Vitest | Node |
| API routes (integration) | `src/app/api/tasks/__tests__/routes.test.ts` | Vitest | Node |
| Components (browser) | `src/components/__tests__/*.browser.test.tsx` | Vitest Browser + Playwright | Chromium |

## DB Injection Pattern (CRITICAL)

All query functions accept an optional `db` parameter. Tests inject an in-memory DB — production uses the default singleton.

```ts
// Production call (uses default db)
const tasks = getAllTasks();

// Test call (uses in-memory db)
const tasks = getAllTasks(testDb);
```

### Creating a test DB

```ts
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

let db: ReturnType<typeof createTestDb>;
beforeEach(() => { db = createTestDb(); });
```

Every test gets a FRESH `:memory:` database — full isolation, no cleanup needed.

## API Route Integration Tests

Mock the db module, then import route handlers AFTER the mock:

```ts
let testDb: ReturnType<typeof createTestDb>;

vi.mock("@/db/index", () => ({
  get db() { return testDb; },
}));

// Dynamic import AFTER mock setup
const { GET, POST } = await import("@/app/api/tasks/route");
const { PATCH, DELETE } = await import("@/app/api/tasks/[id]/route");

beforeEach(() => { testDb = createTestDb(); });
```

### Request helpers

```ts
function makeRequest(body: unknown): Request {
  return new Request("http://localhost/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// Next.js 16+ params are Promises
function makeContext(id: string) {
  return { params: Promise.resolve({ id }) };
}
```

### What to assert on API responses

```ts
expect(res.status).toBe(201);        // Status code
const data = await res.json();
expect(data.title).toBe("Test");     // Response body shape
expect(data.id).toBeTypeOf("number");
```

## Validation Tests

Test Zod schemas directly — no DB needed:

```ts
import { createTaskSchema, updateTaskSchema, taskIdSchema } from "@/lib/validations";

it("rejects empty title", () => {
  expect(createTaskSchema.safeParse({ title: "" }).success).toBe(false);
});

it("coerces string id to number", () => {
  expect(taskIdSchema.safeParse("5").data).toBe(5);
});
```

## Component Browser Tests (Vitest Browser Mode)

File naming: `*.browser.test.tsx` (picked up by the `browser` project).

```tsx
import { render } from "vitest-browser-react";
import { page } from "vitest/browser";

// render() mounts the component, page.getByX() finds elements
render(<MyComponent />);
await expect.element(page.getByText("Hello")).toBeVisible();
await page.getByRole("button", { name: "Submit" }).click();
```

### Key differences from RTL
- `render()` returns `{ result, rerender, unmount }` — NOT locators
- Locators come from `page` import: `page.getByText()`, `page.getByRole()`
- Assertions use `expect.element(locator).toBeVisible()`
- `vi.fn()` works normally for callback props

### Mocking next/navigation

Browser tests need `next/navigation` mocked (setup file at `src/test/browser-setup.ts`):

```ts
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => "/",
}));
```

### Mocking fetch (not MSW)

MSW's node server can't run in browser mode (`node:http` externalized). Stub fetch directly:

```ts
vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
  ok: true,
  json: () => Promise.resolve({ id: 1, title: "Test", status: "todo" }),
}));
```

## MSW Handlers

Located at `src/mocks/handlers.ts`. Used for:
- Node-side integration tests (`src/mocks/server.ts`)
- Development mocking (`src/mocks/browser.ts`)

NOT used in Vitest Browser tests (use `vi.stubGlobal("fetch")` instead).

## Vitest Config (two projects)

```ts
// vitest.config.ts
test: {
  projects: [
    {
      resolve: { alias },
      test: {
        name: "unit",
        environment: "node",
        include: ["src/**/*.test.ts"],
      },
    },
    {
      resolve: { alias },
      test: {
        name: "browser",
        include: ["src/**/*.browser.test.tsx"],
        setupFiles: ["./src/test/browser-setup.ts"],
        browser: {
          enabled: true,
          provider: playwright(),
          instances: [{ browser: "chromium" }],
        },
      },
    },
  ],
}
```

`resolve.alias` MUST be inside each project — not at root level.

## Commands

```bash
npm run test:unit       # 49 unit + integration tests
npm run test:browser    # 9 component tests in Chromium
npm run test:e2e        # 12 Playwright E2E tests
npm run test:all        # Everything
npm run test:watch      # Unit tests in watch mode
npx vitest run --project unit --coverage  # Coverage report
```

## Coverage Target

| Layer | Target | Current |
|-------|--------|---------|
| Unit + Integration | 90%+ | 100% |
| Browser components | Key interactions | 9 tests |
