/**
 * The contract every AI engine implementation fulfils (mock today, real models later).
 * Product modules depend on these types only, never on a provider or model.
 */

export type PersonaId = "skeptic" | "devils_advocate" | "fact_checker";
export type Difficulty = "beginner" | "intermediate" | "expert";

export interface TranscriptMessage {
  sequenceNumber: number;
  sender: "user" | "opponent";
  content: string;
}

export interface AiUsage {
  model: string;
  tokensIn: number;
  tokensOut: number;
  /** Estimated cost in USD. Always 0 for the mock engines. */
  estimatedCost: number;
}

export interface ThesisAnalysis {
  /** `clear`: debate can start as written. `needs_rewording`: offer `suggestions`. */
  status: "clear" | "needs_rewording";
  /** The opinion, trimmed and normalised to one sentence. */
  thesis: string;
  /** Sharper rewordings, empty when the thesis is clear. */
  suggestions: string[];
  /** Short user-facing reason when rewording is suggested. */
  reason: string | null;
}

export interface RebuttalRequest {
  thesis: string;
  personaId: PersonaId;
  difficulty: Difficulty;
  /** Persona system instructions plus the difficulty instructions. */
  instructions: string;
  /** Full transcript so far; the last entry is the user message to answer. */
  transcript: TranscriptMessage[];
}

export interface RebuttalStream {
  textStream: AsyncIterable<string>;
  /** Resolves once the stream has finished. */
  usage: Promise<AiUsage>;
}

export interface EvaluationRequest {
  thesis: string;
  personaId: PersonaId;
  difficulty: Difficulty;
  rubric: string;
  transcript: TranscriptMessage[];
}

export interface AiEngines {
  readonly mode: "mock";
  analyzeThesis(opinion: string): Promise<{ result: ThesisAnalysis; usage: AiUsage }>;
  streamRebuttal(request: RebuttalRequest): RebuttalStream;
  /**
   * Returns the evaluator's raw structured output. The evaluation module validates
   * it with Zod (and retries once), exactly as it will for a real model.
   */
  evaluate(request: EvaluationRequest): Promise<{ output: unknown; usage: AiUsage }>;
}
