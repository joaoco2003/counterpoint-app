import type { ThesisAnalysis } from "../types";

const VAGUE_VERDICT =
  /^(.+?)\s+(is|are|was|were)\s+(good|bad|great|terrible|evil|overrated|underrated|the best|the worst|wrong|right)\.?$/i;

function normalise(opinion: string): string {
  const oneLine = opinion.replace(/\s+/g, " ").trim();
  if (!oneLine) return oneLine;
  const capitalised = oneLine.charAt(0).toUpperCase() + oneLine.slice(1);
  return /[.!?]$/.test(capitalised) ? capitalised : `${capitalised}.`;
}

function subjectOf(thesis: string): string {
  const match = VAGUE_VERDICT.exec(thesis);
  const raw = (match?.[1] ?? thesis.replace(/[.!?]$/, "")).trim();
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

/**
 * Mock Thesis Analyzer: flags opinions that are too short or are a bare verdict
 * ("AI is bad.") and proposes sharper, debatable rewordings (PRD 5.2).
 */
export function mockAnalyzeThesis(opinion: string): ThesisAnalysis {
  const thesis = normalise(opinion);
  const words = thesis.split(" ").filter(Boolean);
  const bareVerdict = VAGUE_VERDICT.test(thesis);

  if (words.length >= 5 && !bareVerdict) {
    return { status: "clear", thesis, suggestions: [], reason: null };
  }

  const subject = subjectOf(thesis);
  // Keep acronyms ("AI", "NFTs") as written; lower-case ordinary words mid-sentence.
  const inner = /^[A-Z]{2}/.test(subject) ? subject : subject.charAt(0).toLowerCase() + subject.slice(1);
  return {
    status: "needs_rewording",
    thesis,
    suggestions: [
      `${subject} does more harm than good to society.`,
      `${subject} should be much more heavily regulated.`,
      `The benefits of ${inner} are overstated.`,
    ],
    reason: bareVerdict
      ? "That's a verdict without a claim. Pick a sharper version so there's something concrete to defend."
      : "That's a bit short to debate. A more specific claim makes for a better argument.",
  };
}
