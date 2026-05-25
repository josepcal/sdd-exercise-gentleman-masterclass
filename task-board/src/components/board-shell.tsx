"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KanbanColumn } from "@/components/kanban-column";
import { AddTaskForm } from "@/components/add-task-form";
import type { Task } from "@/db/schema";
import type { TaskStatus } from "@/lib/validations";

type GroupedTasks = Record<TaskStatus, Task[]>;

type OptimisticAction =
  | { type: "move"; taskId: number; from: TaskStatus; to: TaskStatus; task: Task }
  | { type: "delete"; taskId: number; from: TaskStatus };

const COLUMN_CONFIG: {
  status: TaskStatus;
  title: string;
  icon: string;
  accentColor: string;
}[] = [
  { status: "todo", title: "Por Hacer", icon: "📋", accentColor: "var(--blue)" },
  {
    status: "in_progress",
    title: "En Progreso",
    icon: "⚡",
    accentColor: "var(--yellow)",
  },
  {
    status: "done",
    title: "Terminado",
    icon: "✅",
    accentColor: "var(--green)",
  },
];

interface BoardShellProps {
  initialTasks: GroupedTasks;
}

function tasksReducer(state: GroupedTasks, action: OptimisticAction): GroupedTasks {
  switch (action.type) {
    case "move": {
      const optimisticTask: Task = {
        ...action.task,
        status: action.to,
        position: state[action.to].length,
      };
      return {
        ...state,
        [action.from]: state[action.from].filter((t) => t.id !== action.taskId),
        [action.to]: [...state[action.to], optimisticTask],
      };
    }
    case "delete":
      return {
        ...state,
        [action.from]: state[action.from].filter((t) => t.id !== action.taskId),
      };
  }
}

export function BoardShell({ initialTasks }: BoardShellProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [tasks, addOptimistic] = useOptimistic(initialTasks, tasksReducer);

  function handleMove(taskId: number, newStatus: TaskStatus) {
    let movedTask: Task | undefined;
    let oldStatus: TaskStatus | undefined;

    for (const status of Object.keys(tasks) as TaskStatus[]) {
      const found = tasks[status].find((t) => t.id === taskId);
      if (found) {
        movedTask = found;
        oldStatus = status;
        break;
      }
    }

    if (!movedTask || !oldStatus || oldStatus === newStatus) return;

    const newPosition = tasks[newStatus].length;

    startTransition(async () => {
      addOptimistic({ type: "move", taskId, from: oldStatus!, to: newStatus, task: movedTask! });

      await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, position: newPosition }),
      });

      router.refresh();
    });
  }

  function handleDelete(taskId: number) {
    let oldStatus: TaskStatus | undefined;

    for (const status of Object.keys(tasks) as TaskStatus[]) {
      if (tasks[status].find((t) => t.id === taskId)) {
        oldStatus = status;
        break;
      }
    }

    if (!oldStatus) return;

    startTransition(async () => {
      addOptimistic({ type: "delete", taskId, from: oldStatus! });

      await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });

      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-8 flex-1">
      <AddTaskForm onTaskCreated={() => startTransition(() => router.refresh())} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1">
        {COLUMN_CONFIG.map((col) => (
          <KanbanColumn
            key={col.status}
            title={col.title}
            icon={col.icon}
            status={col.status}
            tasks={tasks[col.status]}
            accentColor={col.accentColor}
            onMove={handleMove}
            onDelete={handleDelete}
          />
        ))}
      </div>
    </div>
  );
}
