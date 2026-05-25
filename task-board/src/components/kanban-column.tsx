"use client";

import { useState } from "react";
import { TaskCard } from "@/components/task-card";
import type { Task } from "@/db/schema";
import type { TaskStatus } from "@/lib/validations";

interface KanbanColumnProps {
  title: string;
  icon: string;
  status: TaskStatus;
  tasks: Task[];
  accentColor: string;
  onMove: (taskId: number, newStatus: TaskStatus) => void;
  onDelete: (taskId: number) => void;
}

export function KanbanColumn({
  title,
  icon,
  status,
  tasks,
  accentColor,
  onMove,
  onDelete,
}: KanbanColumnProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragOver(true);
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    // Only fire if leaving the column entirely (not entering a child)
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragOver(false);

    const taskId = e.dataTransfer.getData("taskId");
    if (!taskId) return;

    onMove(Number(taskId), status);
  }

  return (
    <div
      data-status={status}
      className="flex flex-col rounded-2xl p-4 min-h-[480px]"
      style={{
        background: "var(--gray1)",
        border: isDragOver
          ? `2px dashed ${accentColor}`
          : "2px solid var(--line)",
        transition: "border-color 0.15s ease",
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Column header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-base">{icon}</span>
          <h2
            className="text-sm font-semibold tracking-wide uppercase"
            style={{ color: accentColor }}
          >
            {title}
          </h2>
        </div>
        <span
          className="text-xs font-bold rounded-full px-2 py-0.5"
          style={{
            background: "var(--gray2)",
            color: "var(--subtext)",
          }}
        >
          {tasks.length}
        </span>
      </div>

      {/* Accent line */}
      <div
        className="h-px mb-4 rounded-full"
        style={{ background: accentColor, opacity: 0.4 }}
      />

      {/* Task list */}
      <div className="flex flex-col gap-3 flex-1">
        {tasks.length === 0 ? (
          <div
            className="flex items-center justify-center flex-1 rounded-xl py-8 text-sm"
            style={{
              color: "var(--muted)",
              border: "1px dashed var(--line)",
            }}
          >
            No hay tareas
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              accentColor={accentColor}
              onDelete={onDelete}
              onMove={onMove}
            />
          ))
        )}
      </div>
    </div>
  );
}
