import { NextRequest, NextResponse } from "next/server";
import { getTaskById, updateTask, deleteTask } from "@/lib/queries";
import { updateTaskSchema, taskIdSchema } from "@/lib/validations";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id: rawId } = await context.params;
  const idResult = taskIdSchema.safeParse(rawId);

  if (!idResult.success) {
    return NextResponse.json({ error: "Invalid task id" }, { status: 400 });
  }

  const body = await request.json();
  const bodyResult = updateTaskSchema.safeParse(body);

  if (!bodyResult.success) {
    return NextResponse.json(
      { error: bodyResult.error.issues },
      { status: 422 }
    );
  }

  const task = updateTask(idResult.data, bodyResult.data);

  if (!task) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  return NextResponse.json(task);
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id: rawId } = await context.params;
  const idResult = taskIdSchema.safeParse(rawId);

  if (!idResult.success) {
    return NextResponse.json({ error: "Invalid task id" }, { status: 400 });
  }

  const found = deleteTask(idResult.data);

  if (!found) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: rawId } = await context.params;
  const idResult = taskIdSchema.safeParse(rawId);

  if (!idResult.success) {
    return NextResponse.json({ error: "Invalid task id" }, { status: 400 });
  }

  const task = getTaskById(idResult.data);

  if (!task) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  return NextResponse.json(task);
}
