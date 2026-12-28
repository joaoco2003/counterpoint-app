import { db, schema } from "@/lib/db";

/** Creates a user row directly (what Better Auth's anonymous sign-in would do). */
export async function createTestUser(): Promise<string> {
  const id = crypto.randomUUID();
  await db()
    .insert(schema.user)
    .values({ id, name: "Guest", email: `${id}@test.local`, isAnonymous: true });
  return id;
}

export async function readStream(stream: ReadableStream<Uint8Array>): Promise<string> {
  return new Response(stream).text();
}
