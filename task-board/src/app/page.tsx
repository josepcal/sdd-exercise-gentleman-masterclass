import { getAllTasks } from "@/lib/queries";
import { BoardShell } from "@/components/board-shell";
import type { Task } from "@/db/schema";
import type { TaskStatus } from "@/lib/validations";

type GroupedTasks = Record<TaskStatus, Task[]>;

export default function BoardPage() {
  const allTasks = getAllTasks();

  const grouped: GroupedTasks = {
    todo: [],
    in_progress: [],
    done: [],
  };

  for (const task of allTasks) {
    const status = task.status as TaskStatus;
    if (status in grouped) {
      grouped[status].push(task);
    }
  }

  return (
    <main className="flex flex-col min-h-screen px-6 py-8">
      <header className="mb-8">
        <h1
          className="text-3xl font-bold tracking-tight"
          style={{ color: "var(--fg)" }}
        >
          Task Board
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          Organizá tus tareas con Kanban — arrastrá las cards entre columnas
        </p>
      </header>
      <BoardShell initialTasks={grouped} />
    </main>
  );
}
