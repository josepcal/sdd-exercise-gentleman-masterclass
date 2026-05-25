import { NextResponse } from "next/server";
import { db } from "@/db/index";
import { tasks } from "@/db/schema";

export function POST() {
  db.delete(tasks).run();
  return NextResponse.json({ success: true });
}
