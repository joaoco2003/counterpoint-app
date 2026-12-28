import { z } from "zod";

/** PRD 5.5 (v1.2): open-ended conversation with a per-message limit and a safety cap. */
export const MAX_MESSAGE_CHARS = 1000;
export const MAX_OPINION_CHARS = 280;
export const MAX_USER_MESSAGES = 20;
export const MIN_USER_MESSAGES_FOR_REVIEW = 1;

export const PersonaIdSchema = z.enum(["skeptic", "devils_advocate", "fact_checker"]);
export const DifficultySchema = z.enum(["beginner", "intermediate", "expert"]);

export const OpinionSchema = z
  .string()
  .trim()
  .min(3, "Write the opinion you want to defend.")
  .max(MAX_OPINION_CHARS, `Keep the opinion under ${MAX_OPINION_CHARS} characters.`);

export const NewDebateSchema = z.object({
  originalOpinion: OpinionSchema,
  clarifiedThesis: OpinionSchema,
  personaId: PersonaIdSchema,
  difficulty: DifficultySchema,
});
export type NewDebateInput = z.infer<typeof NewDebateSchema>;

export const UserMessageSchema = z
  .string()
  .trim()
  .min(1, "Write your argument first.")
  .max(MAX_MESSAGE_CHARS, `Keep each message under ${MAX_MESSAGE_CHARS} characters.`);

export type DebateErrorCode =
  | "not_found"
  | "not_active"
  | "invalid_message"
  | "cap_reached"
  | "awaiting_reply"
  | "nothing_to_retry"
  | "too_short_to_review";

export class DebateError extends Error {
  constructor(
    readonly code: DebateErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "DebateError";
  }
}
