import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { counterpointDb?: Database };

/** One pooled client per server process (reused across hot reloads in dev). */
export function db(): Database {
  if (!globalForDb.counterpointDb) {
    const client = postgres(env().DATABASE_URL, { max: 10, prepare: false });
    globalForDb.counterpointDb = drizzle(client, { schema });
  }
  return globalForDb.counterpointDb;
}

export { schema };
