import type { DebateEvaluation } from "./schema";

/**
 * Overall Argumentation Score, computed by the server, never by the model (PRD 6.1):
 * average of the five 1–5 dimension scores × 20, rounded. Range 20–100.
 *
 * Open question 9 in the MVP plan proposes (average − 1) × 25 for a true 0–100
 * range. Change it only here, and before real users have scores to compare.
 */
export function computeOverallScore(dimensions: DebateEvaluation["dimensions"]): number {
  if (dimensions.length === 0) throw new Error("No dimensions to score.");
  const average = dimensions.reduce((sum, d) => sum + d.score, 0) / dimensions.length;
  return Math.round(average * 20);
}
