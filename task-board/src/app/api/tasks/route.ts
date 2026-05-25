import { NextRequest, NextResponse } from "next/server";
import { getAllTasks, createTask } from "@/lib/queries";
import { createTaskSchema } from "@/lib/validations";

export function GET() {
  const taskList = getAllTasks();
  return NextResponse.json(taskList);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const result = createTaskSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      { error: result.error.issues },
      { status: 422 }
    );
  }

  const task = createTask(result.data);
  return NextResponse.json(task, { status: 201 });
}
