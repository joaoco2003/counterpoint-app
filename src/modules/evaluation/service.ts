import "server-only";
import { eq } from "drizzle-orm";
import { ai } from "@/lib/ai";
import { db, schema } from "@/lib/db";
import { recordLlmUsage } from "@/lib/db/usage";
import { claimForEvaluation, getDebate, setEvaluationStatus, type DebateWithMessages } from "@/modules/debate";
import { EVALUATION_RUBRIC } from "./rubric";
import { DebateEvaluationSchema, type DebateEvaluation } from "./schema";
import { computeOverallScore } from "./score";

export interface StoredEvaluation extends DebateEvaluation {
  overallScore: number;
  createdAt: Date;
}

export type ReportState =
  | { state: "not_found" }
  | { state: "not_ready"; debate: DebateWithMessages }
  | { state: "pending"; debate: DebateWithMessages }
  | { state: "failed"; debate: DebateWithMessages }
  | { state: "ready"; debate: DebateWithMessages; evaluation: StoredEvaluation };

async function loadEvaluation(debateId: string): Promise<StoredEvaluation | null> {
  const [row] = await db().select().from(schema.debateEvaluation).where(eq(schema.debateEvaluation.debateId, debateId));
  if (!row) return null;
  const parsed = DebateEvaluationSchema.parse({
    dimensions: row.dimensions,
    strengths: row.strengths,
    weaknesses: row.weaknesses,
    missedOpportunities: row.missedOpportunities,
    overallFeedback: row.overallFeedback,
    debateOutcome: row.debateOutcome,
  });
  return { ...parsed, overallScore: row.overallScore, createdAt: row.createdAt };
}

/** Calls the evaluator and validates its output with Zod, retrying once (PRD 10.2). */
async function runEvaluator({ debate, messages }: DebateWithMessages): Promise<DebateEvaluation> {
  const request = {
    thesis: debate.clarifiedThesis,
    personaId: debate.personaId,
    difficulty: debate.difficulty,
    rubric: EVALUATION_RUBRIC,
    transcript: messages.map(({ sequenceNumber, sender, content }) => ({ sequenceNumber, sender, content })),
  };
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const { output, usage } = await ai().evaluate(request);
    await recordLlmUsage("evaluation", usage, debate.id);
    const parsed = DebateEvaluationSchema.safeParse(output);
    if (parsed.success) return parsed.data;
    lastError = parsed.error;
  }
  throw new Error(`Evaluator output failed validation twice: ${String(lastError)}`);
}

/**
 * Returns the report for a finished debate, generating it if needed. Idempotent:
 * the status claim plus the unique `debate_id` mean at most one evaluation per debate.
 */
export async function getOrCreateReport(userId: string, debateId: string): Promise<ReportState> {
  const found = await getDebate(userId, debateId);
  if (!found) return { state: "not_found" };

  const existing = await loadEvaluation(debateId);
  if (existing) return { state: "ready", debate: found, evaluation: existing };
  if (found.debate.status === "active") return { state: "not_ready", debate: found };

  if (!(await claimForEvaluation(userId, debateId))) {
    // Another request is evaluating right now.
    return { state: "pending", debate: found };
  }

  try {
    const evaluation = await runEvaluator(found);
    await db()
      .insert(schema.debateEvaluation)
      .values({
        id: crypto.randomUUID(),
        debateId,
        dimensions: evaluation.dimensions,
        overallScore: computeOverallScore(evaluation.dimensions),
        strengths: evaluation.strengths,
        weaknesses: evaluation.weaknesses,
        missedOpportunities: evaluation.missedOpportunities,
        overallFeedback: evaluation.overallFeedback,
        debateOutcome: evaluation.debateOutcome,
      })
      .onConflictDoNothing({ target: schema.debateEvaluation.debateId });
    await setEvaluationStatus(debateId, "evaluated");
  } catch (error) {
    console.error("Evaluation failed", { debateId, error });
    await setEvaluationStatus(debateId, "failed");
    const refreshed = (await getDebate(userId, debateId)) ?? found;
    return { state: "failed", debate: refreshed };
  }

  const evaluation = await loadEvaluation(debateId);
  const refreshed = (await getDebate(userId, debateId)) ?? found;
  return evaluation ? { state: "ready", debate: refreshed, evaluation } : { state: "failed", debate: refreshed };
}
