import { describe, expect, it } from "vitest";
import { DebateEvaluationSchema } from "@/modules/evaluation";
import type { PersonaId, TranscriptMessage } from "../types";
import { buildMockRebuttal } from "./debate";
import { buildMockEvaluation } from "./evaluation";
import { mockAnalyzeThesis } from "./thesis";

const request = (
  personaId: PersonaId,
  transcript: TranscriptMessage[],
  difficulty: "beginner" | "intermediate" | "expert" = "intermediate",
) => ({
  thesis: "Remote work is better than working in an office.",
  personaId,
  difficulty,
  instructions: "",
  transcript,
});

const user = (sequenceNumber: number, content: string): TranscriptMessage => ({
  sequenceNumber,
  sender: "user",
  content,
});
const opponent = (sequenceNumber: number, content: string): TranscriptMessage => ({
  sequenceNumber,
  sender: "opponent",
  content,
});

describe("mock Thesis Analyzer", () => {
  it("accepts a specific, debatable opinion as written", () => {
    const result = mockAnalyzeThesis("remote work is better than working in an office");
    expect(result).toEqual({
      status: "clear",
      thesis: "Remote work is better than working in an office.",
      suggestions: [],
      reason: null,
    });
  });

  it("asks to sharpen a bare verdict and keeps acronyms intact", () => {
    const result = mockAnalyzeThesis("AI is bad.");
    expect(result.status).toBe("needs_rewording");
    expect(result.suggestions).toHaveLength(3);
    expect(result.suggestions).toContain("The benefits of AI are overstated.");
  });
});

describe("mock Debate Engine", () => {
  it("quotes the user's message so the reply responds to it", () => {
    const reply = buildMockRebuttal(request("skeptic", [user(1, "Commuting wastes two hours a day for most workers")]));
    expect(reply).toContain("Commuting wastes two hours a day for most workers");
  });

  it("gives each persona a distinct reply to the same argument", () => {
    const transcript = [user(1, "Remote work makes people more productive.")];
    const replies = (["skeptic", "devils_advocate", "fact_checker"] as const).map((p) =>
      buildMockRebuttal(request(p, transcript)),
    );
    expect(new Set(replies).size).toBe(3);
  });

  it("does not repeat itself across consecutive turns", () => {
    const transcript: TranscriptMessage[] = [];
    const replies: string[] = [];
    for (let i = 0; i < 5; i++) {
      transcript.push(user(transcript.length + 1, "Same point again."));
      const reply = buildMockRebuttal(request("devils_advocate", transcript));
      replies.push(reply);
      transcript.push(opponent(transcript.length + 1, reply));
    }
    expect(new Set(replies).size).toBe(5);
  });

  it("acknowledges a supported argument after the opening (no objection for its own sake)", () => {
    const reply = buildMockRebuttal(
      request("skeptic", [
        user(1, "Remote is better."),
        opponent(2, "Why?"),
        user(3, "Because a 2023 study found output rose 13%."),
      ]),
    );
    expect(reply.startsWith("That's a fair point")).toBe(true);
  });

  it("is shorter on Beginner and adds a follow-up on Expert", () => {
    const transcript = [user(1, "Remote work is better.")];
    const beginner = buildMockRebuttal(request("skeptic", transcript, "beginner"));
    const expert = buildMockRebuttal(request("skeptic", transcript, "expert"));
    expect(beginner.length).toBeLessThan(expert.length);
  });
});

describe("mock Evaluation Engine", () => {
  const evaluationRequest = (transcript: TranscriptMessage[]) => ({
    thesis: "Remote work is better than working in an office.",
    personaId: "fact_checker" as const,
    difficulty: "intermediate" as const,
    rubric: "",
    transcript,
  });

  it("returns output that satisfies the evaluation contract", () => {
    const output = buildMockEvaluation(evaluationRequest([user(1, "It is better."), opponent(2, "Source?")]));
    expect(DebateEvaluationSchema.safeParse(output).success).toBe(true);
  });

  it("scores supported, engaged arguments higher than bare assertions", () => {
    const weak = DebateEvaluationSchema.parse(
      buildMockEvaluation(evaluationRequest([user(1, "It's better."), opponent(2, "Why?"), user(3, "It just is.")])),
    );
    const strong = DebateEvaluationSchema.parse(
      buildMockEvaluation(
        evaluationRequest([
          user(
            1,
            "Remote work is better because commuting costs most workers over an hour a day, for example in London.",
          ),
          opponent(2, "Source?"),
          user(
            3,
            "Fair point, I can't cite it here. However, a 2023 study found output rose 13%, so the benefit seems real.",
          ),
        ]),
      ),
    );
    const total = (e: typeof weak) => e.dimensions.reduce((s, d) => s + d.score, 0);
    expect(total(strong)).toBeGreaterThan(total(weak));
  });

  it("links feedback to real message numbers", () => {
    const output = DebateEvaluationSchema.parse(
      buildMockEvaluation(
        evaluationRequest([user(1, "Because 40% of people say so."), opponent(2, "Hm."), user(3, "Trust me.")]),
      ),
    );
    expect(output.strengths[0]?.messageId).toBe("1");
    expect(output.weaknesses[0]?.messageId).toBe("3");
  });
});
