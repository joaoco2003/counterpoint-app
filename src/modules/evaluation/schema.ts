import { z } from "zod";

/** PRD 10.2: the contract, validation and TypeScript type of every evaluation. */
export const DimensionName = z.enum([
  "logical_consistency",
  "evidence_quality",
  "counterargument_handling",
  "clarity_structure",
  "intellectual_honesty",
]);
export type DimensionName = z.infer<typeof DimensionName>;

export const DebateEvaluationSchema = z.object({
  dimensions: z
    .array(
      z.object({
        name: DimensionName,
        score: z.number().int().min(1).max(5),
        explanation: z.string(),
      }),
    )
    .length(5)
    .refine((dims) => new Set(dims.map((d) => d.name)).size === 5, "Each dimension must appear exactly once."),
  strengths: z.array(z.object({ messageId: z.string(), explanation: z.string() })),
  weaknesses: z.array(
    z.object({
      messageId: z.string(),
      category: z.string(),
      explanation: z.string(),
      suggestedImprovement: z.string(),
    }),
  ),
  missedOpportunities: z.array(z.string()),
  overallFeedback: z.string(),
  debateOutcome: z.enum(["USER_STRONGER", "OPPONENT_STRONGER", "INCONCLUSIVE"]),
});
export type DebateEvaluation = z.infer<typeof DebateEvaluationSchema>;

export const DIMENSION_LABELS: Record<DimensionName, string> = {
  logical_consistency: "Logical Consistency",
  evidence_quality: "Evidence Quality",
  counterargument_handling: "Counterargument Handling",
  clarity_structure: "Clarity & Structure",
  intellectual_honesty: "Intellectual Honesty",
};

export const OUTCOME_LABELS: Record<DebateEvaluation["debateOutcome"], string> = {
  USER_STRONGER: "You made the stronger case",
  OPPONENT_STRONGER: "Your opponent made the stronger case",
  INCONCLUSIVE: "The debate was inconclusive",
};
