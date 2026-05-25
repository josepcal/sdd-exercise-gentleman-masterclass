import type { APIRequestContext } from "@playwright/test";

export async function resetDatabase(request: APIRequestContext): Promise<void> {
  await request.post("/api/tasks/reset");
}
