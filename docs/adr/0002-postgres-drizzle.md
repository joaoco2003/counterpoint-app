# 2. Postgres with Drizzle; local Postgres for development and tests

Date: 2026-11-30 · Status: accepted

## Context
The PRD calls for managed Postgres (Neon or Supabase) with schema and migrations in code. No hosting accounts exist yet.

## Decision
Drizzle ORM with the `postgres` driver. The schema lives in `src/lib/db/schema.ts`; SQL migrations are generated into `drizzle/` with `pnpm db:generate` and applied with `pnpm db:migrate`. Development and tests use a local Postgres 16; CI uses a Postgres service container. Unit and integration tests run against a separate `counterpoint_test` database.

Constraints that carry product rules: unique `(debate_id, sequence_number)` on messages, unique `debate_id` on evaluations (one report per debate).

## Consequences
Picking Neon or Supabase later only changes `DATABASE_URL`. CI fails if `drizzle/` and the schema drift apart.
