"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface AddTaskFormProps {
  onTaskCreated?: () => void;
}

export function AddTaskForm({ onTaskCreated }: AddTaskFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("El título es requerido");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), description: description.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Error al crear la tarea");
        return;
      }

      setTitle("");
      setDescription("");
      onTaskCreated?.();
      router.refresh();
    } catch {
      setError("Error al conectar con el servidor");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl p-5"
      style={{
        background: "var(--gray1)",
        border: "1px solid var(--line)",
      }}
    >
      <h2
        className="text-sm font-semibold uppercase tracking-wide mb-4"
        style={{ color: "var(--accent)" }}
      >
        ✦ Nueva tarea
      </h2>

      <div className="flex flex-col sm:flex-row gap-3">
        {/* Title */}
        <div className="flex flex-col gap-1 flex-1">
          <input
            type="text"
            placeholder="Título de la tarea..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-lg px-4 py-2.5 text-sm outline-none transition-colors duration-150"
            style={{
              background: "var(--gray2)",
              color: "var(--fg)",
              border: error ? "1px solid var(--red)" : "1px solid var(--line)",
            }}
            onFocus={(e) => {
              if (!error) e.currentTarget.style.borderColor = "var(--accent)";
            }}
            onBlur={(e) => {
              if (!error) e.currentTarget.style.borderColor = "var(--line)";
            }}
          />
          {error && (
            <span className="text-xs" style={{ color: "var(--red)" }}>
              {error}
            </span>
          )}
        </div>

        {/* Description */}
        <input
          type="text"
          placeholder="Descripción (opcional)..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="rounded-lg px-4 py-2.5 text-sm outline-none transition-colors duration-150 flex-1"
          style={{
            background: "var(--gray2)",
            color: "var(--fg)",
            border: "1px solid var(--line)",
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = "var(--accent)";
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = "var(--line)";
          }}
        />

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg px-5 py-2.5 text-sm font-semibold transition-opacity duration-150 shrink-0"
          style={{
            background: "var(--accent)",
            color: "var(--bg)",
            opacity: isSubmitting ? 0.6 : 1,
            cursor: isSubmitting ? "not-allowed" : "pointer",
          }}
        >
          {isSubmitting ? "Creando..." : "+ Agregar"}
        </button>
      </div>
    </form>
  );
}
