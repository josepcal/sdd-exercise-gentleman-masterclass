---
name: task-board-components
description: >
  React 19 component patterns for Task Board — useOptimistic, startTransition, Server/Client split, drag-and-drop.
  Trigger: When editing files in src/components/, src/app/page.tsx, or adding new UI features to the board.
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "1.0"
---

## When to Use

- Creating or editing components in `src/components/`
- Modifying the board page (`src/app/page.tsx`)
- Adding interactivity, drag-and-drop, or optimistic updates

## Critical Patterns

### Server/Client Component boundary

| File | Type | Responsibility |
|------|------|----------------|
| `page.tsx` | Server Component | Fetch from DB directly (no API call), group data, pass to shell |
| `board-shell.tsx` | Client Component | Own optimistic state, pass handlers down |
| `kanban-column.tsx` | Client Component | Drop target, render cards |
| `task-card.tsx` | Client Component | Draggable, receive handlers as props |
| `add-task-form.tsx` | Client Component | Form, fetch to API, trigger refresh |

Server Components call `@/lib/queries` directly — NEVER fetch your own API routes from a Server Component.

### Optimistic updates: useOptimistic + startTransition

```tsx
import { useOptimistic, useTransition } from "react";

type OptimisticAction =
  | { type: "move"; taskId: number; from: TaskStatus; to: TaskStatus; task: Task }
  | { type: "delete"; taskId: number; from: TaskStatus };

function reducer(state: GroupedTasks, action: OptimisticAction): GroupedTasks {
  switch (action.type) {
    case "move": { /* remove from old, add to new */ }
    case "delete": { /* filter out */ }
  }
}

// In the component:
const [, startTransition] = useTransition();
const [tasks, addOptimistic] = useOptimistic(initialTasks, reducer);

function handleAction(taskId: number) {
  startTransition(async () => {
    addOptimistic({ type: "delete", taskId, from: status });
    await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    router.refresh();
  });
}
```

Rules:
- `addOptimistic` MUST be called inside `startTransition` — React 19 throws otherwise
- Props from Server Component (`initialTasks`) are ALWAYS the source of truth
- When `router.refresh()` resolves, optimistic overlay is automatically discarded
- NEVER use `useState` to mirror server props
- NEVER use `useEffect` to sync props → state

### Drag-and-drop: HTML5 native API

```tsx
// Card (drag source)
<div
  draggable="true"
  onDragStart={(e) => e.dataTransfer.setData("text/plain", String(task.id))}
>

// Column (drop target)
<div
  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
  onDragLeave={() => setDragOver(false)}
  onDrop={(e) => {
    e.preventDefault();
    setDragOver(false);
    const taskId = Number(e.dataTransfer.getData("text/plain"));
    onMove(taskId, status);
  }}
>
```

No external drag library — HTML5 API keeps dependencies minimal.

### Refresh pattern after mutations

```tsx
// From BoardShell — wrap in transition
<AddTaskForm onTaskCreated={() => startTransition(() => router.refresh())} />
```

`router.refresh()` revalidates the Server Component, which re-fetches from DB and passes fresh `initialTasks` — `useOptimistic` picks up the new baseline automatically.

## Component hierarchy

```
page.tsx (SC)
└── BoardShell (CC) — useOptimistic owner
    ├── AddTaskForm (CC) — POST /api/tasks
    ├── KanbanColumn "todo" (CC) — drop target
    │   └── TaskCard[] (CC) — draggable
    ├── KanbanColumn "in_progress" (CC)
    │   └── TaskCard[]
    └── KanbanColumn "done" (CC)
        └── TaskCard[]
```
