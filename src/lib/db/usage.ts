import "server-only";
import type { AiUsage } from "@/lib/ai/types";
import { db, schema } from "./index";

/** One `llm_usage` row per AI call, from day 1 (PRD 10.4). Mock calls cost 0. */
export async function recordLlmUsage(
  kind: "debate" | "thesis" | "evaluation",
  usage: AiUsage,
  debateId: string | null = null,
): Promise<void> {
  await db()
    .insert(schema.llmUsage)
    .values({
      id: crypto.randomUUID(),
      debateId,
      kind,
      model: usage.model,
      tokensIn: usage.tokensIn,
      tokensOut: usage.tokensOut,
      estimatedCost: usage.estimatedCost.toFixed(6),
    });
}
