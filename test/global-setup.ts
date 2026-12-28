import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

/** Applies migrations to the test database once per run. */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL ?? "postgres://counterpoint:counterpoint@localhost:5432/counterpoint_test";
  const client = postgres(url, { max: 1, onnotice: () => {} });
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  await client.end();
}
