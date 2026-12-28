import "server-only";
import { ai } from "@/lib/ai";
import type { AiUsage, Difficulty, PersonaId, RebuttalStream, ThesisAnalysis, TranscriptMessage } from "@/lib/ai";
import { opponentInstructions } from "./personas";

export {
  COMMON_RULES,
  DIFFICULTIES,
  DIFFICULTY_IDS,
  PERSONAS,
  PERSONA_IDS,
  opponentInstructions,
  type OpponentPersona,
} from "./personas";
export { TOPIC_SUGGESTIONS } from "./topics";

/** Thesis Analyzer (PRD 5.2): is the opinion clear enough to debate? */
export async function analyzeThesis(opinion: string): Promise<{ result: ThesisAnalysis; usage: AiUsage }> {
  return ai().analyzeThesis(opinion);
}

/** Debate Engine (PRD 10.1): stream the opponent's reply to the last user message. */
export function streamOpponentReply(input: {
  thesis: string;
  personaId: PersonaId;
  difficulty: Difficulty;
  transcript: TranscriptMessage[];
}): RebuttalStream {
  return ai().streamRebuttal({ ...input, instructions: opponentInstructions(input.personaId, input.difficulty) });
}
