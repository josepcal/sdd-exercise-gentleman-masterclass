import { describe, it, expect } from "vitest";
import { createTaskSchema, updateTaskSchema, taskIdSchema } from "@/lib/validations";

describe("createTaskSchema", () => {
  it("passes with valid title", () => {
    const result = createTaskSchema.safeParse({ title: "My task" });
    expect(result.success).toBe(true);
  });

  it("passes with title and description", () => {
    const result = createTaskSchema.safeParse({
      title: "My task",
      description: "Some details",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.description).toBe("Some details");
    }
  });

  it("fails when title is missing", () => {
    const result = createTaskSchema.safeParse({ description: "No title" });
    expect(result.success).toBe(false);
  });

  it("fails when title is empty string", () => {
    const result = createTaskSchema.safeParse({ title: "" });
    expect(result.success).toBe(false);
  });

  it("description is optional", () => {
    const result = createTaskSchema.safeParse({ title: "Valid" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.description).toBeUndefined();
    }
  });
});

describe("updateTaskSchema", () => {
  it("passes with valid status", () => {
    expect(updateTaskSchema.safeParse({ status: "todo" }).success).toBe(true);
    expect(updateTaskSchema.safeParse({ status: "in_progress" }).success).toBe(true);
    expect(updateTaskSchema.safeParse({ status: "done" }).success).toBe(true);
  });

  it("fails with invalid status", () => {
    const result = updateTaskSchema.safeParse({ status: "pending" });
    expect(result.success).toBe(false);
  });

  it("passes with empty object (all fields optional)", () => {
    expect(updateTaskSchema.safeParse({}).success).toBe(true);
  });

  it("passes with position as non-negative integer", () => {
    expect(updateTaskSchema.safeParse({ position: 0 }).success).toBe(true);
    expect(updateTaskSchema.safeParse({ position: 5 }).success).toBe(true);
  });

  it("fails with negative position", () => {
    expect(updateTaskSchema.safeParse({ position: -1 }).success).toBe(false);
  });
});

describe("taskIdSchema", () => {
  it("coerces string to number", () => {
    const result = taskIdSchema.safeParse("42");
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe(42);
  });

  it("passes with positive number", () => {
    expect(taskIdSchema.safeParse(1).success).toBe(true);
  });

  it("fails with zero", () => {
    expect(taskIdSchema.safeParse(0).success).toBe(false);
  });

  it("fails with negative number", () => {
    expect(taskIdSchema.safeParse(-5).success).toBe(false);
  });
});
