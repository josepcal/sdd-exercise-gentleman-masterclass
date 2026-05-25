import { z } from "zod";

export const STATUS = {
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  DONE: "done",
} as const;

type Status = (typeof STATUS)[keyof typeof STATUS];

export const createTaskSchema = z.object({
  title: z.string().min(1, { error: "Title is required" }),
  description: z.string().optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
  position: z.number().int().nonnegative().optional(),
});

export const taskIdSchema = z.coerce.number().int().positive();

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type TaskStatus = Status;
