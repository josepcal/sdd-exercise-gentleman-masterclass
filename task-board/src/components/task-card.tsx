"use client";

import { useState } from "react";
import type { Task } from "@/db/schema";
import type { TaskStatus } from "@/lib/validations";

const STATUS_ORDER: TaskStatus[] = ["todo", "in_progress", "done"];

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "Por Hacer",
  in_progress: "En Progreso",
  done: "Terminado",
};

interface TaskCardProps {
  task: Task;
  accentColor: string;
  onDelete: (taskId: number) => void;
  onMove: (taskId: number, newStatus: TaskStatus) => void;
}

export function TaskCard({ task, accentColor, onDelete, onMove }: TaskCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  function handleDragStart(e: React.DragEvent<HTMLDivElement>) {
    e.dataTransfer.setData("taskId", String(task.id));
    e.dataTransfer.effectAllowed = "move";
  }

  const currentIndex = STATUS_ORDER.indexOf(task.status as TaskStatus);
  const canMoveLeft = currentIndex > 0;
  const canMoveRight = currentIndex < STATUS_ORDER.length - 1;

  function moveLeft() {
    if (canMoveLeft) {
      onMove(task.id, STATUS_ORDER[currentIndex - 1]);
    }
  }

  function moveRight() {
    if (canMoveRight) {
      onMove(task.id, STATUS_ORDER[currentIndex + 1]);
    }
  }

  return (
    <div
      data-testid={`task-${task.id}`}
      draggable
      onDragStart={handleDragStart}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="rounded-xl p-4 cursor-grab active:cursor-grabbing select-none"
      style={{
        background: "var(--gray2)",
        border: isHovered ? `1px solid ${accentColor}` : "1px solid var(--line)",
        transition: "border-color 0.15s ease, box-shadow 0.15s ease",
        boxShadow: isHovered ? `0 0 0 1px ${accentColor}22` : "none",
      }}
    >
      {/* Title */}
      <p
        className="text-sm font-semibold leading-snug mb-1"
        style={{ color: "var(--fg)" }}
      >
        {task.title}
      </p>

      {/* Description */}
      {task.description && (
        <p
          className="text-xs leading-relaxed mb-3"
          style={{ color: "var(--subtext)" }}
        >
          {task.description}
        </p>
      )}

      {/* Footer: status badge + actions */}
      <div className="flex items-center justify-between mt-2">
        {/* Status badge */}
        <span
          className="text-xs px-2 py-0.5 rounded-full font-medium"
          style={{
            background: "var(--gray1)",
            color: accentColor,
            border: `1px solid ${accentColor}44`,
          }}
        >
          {STATUS_LABELS[task.status as TaskStatus]}
        </span>

        {/* Actions — visible on hover */}
        <div
          className="flex items-center gap-1 transition-opacity duration-150"
          style={{ opacity: isHovered ? 1 : 0 }}
        >
          {canMoveLeft && (
            <button
              onClick={moveLeft}
              title="Mover a la izquierda"
              className="rounded-md px-1.5 py-0.5 text-xs font-bold transition-colors duration-100"
              style={{
                color: "var(--subtext)",
                background: "var(--gray1)",
                border: "1px solid var(--line)",
              }}
            >
              ←
            </button>
          )}
          {canMoveRight && (
            <button
              onClick={moveRight}
              title="Mover a la derecha"
              className="rounded-md px-1.5 py-0.5 text-xs font-bold transition-colors duration-100"
              style={{
                color: "var(--subtext)",
                background: "var(--gray1)",
                border: "1px solid var(--line)",
              }}
            >
              →
            </button>
          )}
          <button
            onClick={() => onDelete(task.id)}
            title="Eliminar tarea"
            className="rounded-md px-1.5 py-0.5 text-xs font-bold transition-colors duration-100"
            style={{
              color: "var(--red)",
              background: "var(--gray1)",
              border: "1px solid var(--line)",
            }}
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
