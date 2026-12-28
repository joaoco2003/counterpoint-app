import "server-only";
import { z } from "zod";

const EnvSchema = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url().default("http://localhost:3000"),
  AI_MODE: z.enum(["mock"]).default("mock"),
  MOCK_STREAM_DELAY_MS: z.coerce.number().int().min(0).max(1000).default(25),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type Env = z.infer<typeof EnvSchema>;

/**
 * Validated server environment. Parsed lazily so `next build` does not need
 * runtime secrets; the first server-side access fails loudly if anything is missing.
 */
let cached: Env | undefined;

export function env(): Env {
  if (!cached) {
    const parsed = EnvSchema.safeParse(process.env);
    if (!parsed.success) {
      throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
    }
    cached = parsed.data;
  }
  return cached;
}
