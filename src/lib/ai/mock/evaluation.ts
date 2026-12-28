import type { EvaluationRequest, PersonaId, TranscriptMessage } from "../types";
import { looksSupported } from "./debate";

/**
 * Mock evaluator. It scores the user's messages with transparent heuristics so the
 * report changes with what the user wrote, and returns output in the exact shape
 * the real evaluator must produce (validated by modules/evaluation).
 */

const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n)));

const ENGAGES = /\b(you said|you claim|your point|however|but|that's true|true,|granted|fair point|i agree|even if)\b/i;
const HEDGES = /\b(might|may|perhaps|probably|i'm not sure|uncertain|fair point|i agree|you're right|granted)\b/i;
const CONNECTIVES = /\b(therefore|so|thus|which means|it follows|because)\b/i;

const MISSED: Record<PersonaId, string[]> = {
  skeptic: [
    "State the assumption your argument rests on, then defend it directly.",
    "Offer one concrete, checkable example early instead of a general statement.",
  ],
  devils_advocate: [
    "Steelman the opposing side before answering it; it makes your rebuttal land harder.",
    "Weigh costs against benefits explicitly instead of only listing benefits.",
  ],
  fact_checker: [
    "Separate the measurable part of your claim from the value judgement.",
    "Name the kind of source that would settle the factual question, even if you can't cite it here.",
  ],
};

export function buildMockEvaluation(request: EvaluationRequest): unknown {
  const mine: TranscriptMessage[] = request.transcript.filter((m) => m.sender === "user");
  if (mine.length === 0) throw new Error("Nothing to evaluate: the user wrote no messages.");

  const supported = mine.filter((m) => looksSupported(m.content));
  const engaged = mine.slice(1).filter((m) => ENGAGES.test(m.content));
  const hedged = mine.filter((m) => HEDGES.test(m.content));
  const avgLength = mine.reduce((sum, m) => sum + m.content.length, 0) / mine.length;
  const supportRatio = supported.length / mine.length;

  const scores = {
    logical_consistency: clamp(
      2 + (mine.some((m) => CONNECTIVES.test(m.content)) ? 1 : 0) + (mine.length >= 3 ? 1 : 0),
    ),
    evidence_quality: clamp(1 + supportRatio * 4),
    counterargument_handling: clamp(mine.length === 1 ? 1 : 1 + (engaged.length / (mine.length - 1)) * 4),
    clarity_structure: clamp(avgLength < 40 ? 2 : avgLength <= 700 ? 4 : 3),
    intellectual_honesty: clamp(2 + Math.min(hedged.length, 2) + (engaged.length > 0 ? 1 : 0)),
  };

  const explain: Record<keyof typeof scores, string> = {
    logical_consistency:
      scores.logical_consistency >= 4
        ? "Your steps connect: claims lead to conclusions with explicit reasoning."
        : "Several claims stand side by side without showing how one leads to the next.",
    evidence_quality:
      scores.evidence_quality >= 4
        ? "Most of your messages back their claims with a reason, example or figure."
        : "Many claims arrive without a reason, example or figure behind them.",
    counterargument_handling:
      scores.counterargument_handling >= 4
        ? "You engaged with the opponent's objections instead of restating your position."
        : "You often restated your position rather than answering the objection in front of you.",
    clarity_structure:
      scores.clarity_structure >= 4
        ? "Your messages were focused and easy to follow."
        : "Your messages were either too brief to carry an argument or long enough to lose the thread.",
    intellectual_honesty:
      scores.intellectual_honesty >= 4
        ? "You acknowledged uncertainty and conceded fair points, which strengthens your credibility."
        : "You rarely acknowledged uncertainty or the opponent's valid points.",
  };

  const best = [...mine].sort(
    (a, b) =>
      Number(looksSupported(b.content)) - Number(looksSupported(a.content)) || b.content.length - a.content.length,
  )[0];
  const weakest = mine.find((m) => !looksSupported(m.content));

  const average = Object.values(scores).reduce((s, n) => s + n, 0) / 5;

  return {
    dimensions: (Object.keys(scores) as (keyof typeof scores)[]).map((name) => ({
      name,
      score: scores[name],
      explanation: explain[name],
    })),
    strengths: best
      ? [
          {
            messageId: String(best.sequenceNumber),
            explanation:
              "Your strongest message: it gives a concrete reason the opponent has to answer, rather than a bare assertion.",
          },
        ]
      : [],
    weaknesses: weakest
      ? [
          {
            messageId: String(weakest.sequenceNumber),
            category: "unsupported_claim",
            explanation: "This asserts a claim without a reason, example or figure, so it is easy to dismiss.",
            suggestedImprovement:
              'Instead of stating it flatly, a stronger version would add one specific reason or example, for instance: "…because in X, Y happened."',
          },
        ]
      : [],
    missedOpportunities: MISSED[request.personaId],
    overallFeedback:
      average >= 3.6
        ? "A well-argued defence: you supported your claims and engaged with the objections. Push further by anticipating the strongest counterargument before it is raised."
        : average <= 2.4
          ? "Your position came across as assertion more than argument. Give reasons and examples, and answer each objection directly."
          : "A reasonable start with some solid moments. The biggest gains will come from backing each claim and engaging directly with the opponent's points.",
    debateOutcome: average >= 3.6 ? "USER_STRONGER" : average <= 2.4 ? "OPPONENT_STRONGER" : "INCONCLUSIVE",
  };
}
