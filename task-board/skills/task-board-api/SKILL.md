---
name: task-board-api
description: >
  API route patterns for Task Board — thin handlers, Zod validation, proper status codes, Next.js 16 async params.
  Trigger: When editing files in src/app/api/, adding new API routes, or working with request/response handling.
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "1.0"
---

## When to Use

- Creating or editing API route handlers in `src/app/api/`
- Adding validation to request bodies or params
- Working with HTTP status codes or error responses

## Critical Patterns

### Route handler structure

```tsx
import { NextRequest, NextResponse } from "next/server";
import { createTask } from "@/lib/queries";
import { createTaskSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const result = createTaskSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json({ error: result.error.issues }, { status: 422 });
  }

  const task = createTask(result.data);
  return NextResponse.json(task, { status: 201 });
}
```

### Dynamic route params are Promises (Next.js 16+)

```tsx
type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id: rawId } = await context.params;  // MUST await
  const idResult = taskIdSchema.safeParse(rawId);
  if (!idResult.success) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  // ...
}
```

NEVER destructure `params` synchronously — it is a `Promise` in Next.js 16+.

### Status code convention

| Code | When |
|------|------|
| 200 | Successful read, update, or delete |
| 201 | Successful creation (POST) |
| 400 | Invalid route param (bad id format) |
| 404 | Resource not found |
| 422 | Request body fails Zod validation |

### Handler rules

- Handlers are THIN — validate input, delegate to `@/lib/queries`, return response
- Always use `safeParse` (not `parse`) — never throw from validation
- Error shape: `{ error: string | ZodIssue[] }`
- Success shape: the entity itself (task object or `{ success: true }`)

## File Structure

```
src/app/api/tasks/
├── route.ts          ← GET (list all) + POST (create)
└── [id]/route.ts     ← GET (by id) + PATCH (update) + DELETE
```
