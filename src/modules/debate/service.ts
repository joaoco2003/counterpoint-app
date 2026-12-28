import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import type { TranscriptMessage } from "@/lib/ai";
import { db, schema } from "@/lib/db";
import { recordLlmUsage } from "@/lib/db/usage";
import { streamOpponentReply } from "@/modules/ai-debate-engine";
import {
  DebateError,
  MAX_USER_MESSAGES,
  MIN_USER_MESSAGES_FOR_REVIEW,
  NewDebateSchema,
  UserMessageSchema,
  type NewDebateInput,
} from "./rules";

export type DebateRow = typeof schema.debate.$inferSelect;
export type MessageRow = typeof schema.debateMessage.$inferSelect;

export interface DebateWithMessages {
  debate: DebateRow;
  messages: MessageRow[];
}

const toTranscript = (messages: MessageRow[]): TranscriptMessage[] =>
  messages.map(({ sequenceNumber, sender, content }) => ({ sequenceNumber, sender, content }));

export async function createDebate(userId: string, input: NewDebateInput): Promise<string> {
  const values = NewDebateSchema.parse(input);
  const id = crypto.randomUUID();
  await db()
    .insert(schema.debate)
    .values({ id, userId, ...values });
  return id;
}

/** A debate and its transcript, only if it belongs to `userId` (data isolation, PRD 14). */
export async function getDebate(userId: string, debateId: string): Promise<DebateWithMessages | null> {
  const [debate] = await db()
    .select()
    .from(schema.debate)
    .where(and(eq(schema.debate.id, debateId), eq(schema.debate.userId, userId)));
  if (!debate) return null;
  const messages = await db()
    .select()
    .from(schema.debateMessage)
    .where(eq(schema.debateMessage.debateId, debateId))
    .orderBy(asc(schema.debateMessage.sequenceNumber));
  return { debate, messages };
}

export async function listDebates(userId: string, limit = 20): Promise<DebateRow[]> {
  return db()
    .select()
    .from(schema.debate)
    .where(eq(schema.debate.userId, userId))
    .orderBy(desc(schema.debate.createdAt))
    .limit(limit);
}

async function requireDebate(userId: string, debateId: string): Promise<DebateWithMessages> {
  const found = await getDebate(userId, debateId);
  if (!found) throw new DebateError("not_found", "Debate not found.");
  return found;
}

/**
 * Streams the opponent's reply as UTF-8 text and saves it when the stream ends.
 * The user's message must already be saved, so a provider failure never loses it.
 * When the safety cap is reached, the debate is completed after this reply.
 */
function replyStream(debate: DebateRow, transcript: TranscriptMessage[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const nextSequence = (transcript.at(-1)?.sequenceNumber ?? 0) + 1;
  const userCount = transcript.filter((m) => m.sender === "user").length;

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const reply = streamOpponentReply({
          thesis: debate.clarifiedThesis,
          personaId: debate.personaId,
          difficulty: debate.difficulty,
          transcript,
        });
        let text = "";
        for await (const chunk of reply.textStream) {
          text += chunk;
          controller.enqueue(encoder.encode(chunk));
        }
        const content = text.trim();
        await db().insert(schema.debateMessage).values({
          id: crypto.randomUUID(),
          debateId: debate.id,
          sender: "opponent",
          content,
          sequenceNumber: nextSequence,
        });
        await recordLlmUsage("debate", await reply.usage, debate.id);
        if (userCount >= MAX_USER_MESSAGES) {
          await db()
            .update(schema.debate)
            .set({ status: "completed", completedAt: new Date() })
            .where(and(eq(schema.debate.id, debate.id), eq(schema.debate.status, "active")));
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });
}

/** Saves the user's argument, then streams the opponent's rebuttal (PRD 11.6). */
export async function sendUserMessage(
  userId: string,
  debateId: string,
  rawContent: string,
): Promise<ReadableStream<Uint8Array>> {
  const parsed = UserMessageSchema.safeParse(rawContent);
  if (!parsed.success) {
    throw new DebateError("invalid_message", parsed.error.issues[0]?.message ?? "Invalid message.");
  }

  const { debate, transcript } = await db().transaction(async (tx) => {
    // Lock the debate row so two tabs can't post at the same time.
    const [locked] = await tx
      .select()
      .from(schema.debate)
      .where(and(eq(schema.debate.id, debateId), eq(schema.debate.userId, userId)))
      .for("update");
    if (!locked) throw new DebateError("not_found", "Debate not found.");
    if (locked.status !== "active") throw new DebateError("not_active", "This debate has ended.");

    const messages = await tx
      .select()
      .from(schema.debateMessage)
      .where(eq(schema.debateMessage.debateId, debateId))
      .orderBy(asc(schema.debateMessage.sequenceNumber));
    const last = messages.at(-1);
    if (last?.sender === "user") {
      throw new DebateError("awaiting_reply", "Your opponent hasn't answered your last message yet.");
    }
    if (messages.filter((m) => m.sender === "user").length >= MAX_USER_MESSAGES) {
      throw new DebateError("cap_reached", "This debate has reached its message limit.");
    }

    const [saved] = await tx
      .insert(schema.debateMessage)
      .values({
        id: crypto.randomUUID(),
        debateId,
        sender: "user",
        content: parsed.data,
        sequenceNumber: (last?.sequenceNumber ?? 0) + 1,
      })
      .returning();
    if (!saved) throw new Error("Failed to save the message.");
    return { debate: locked, transcript: toTranscript([...messages, saved]) };
  });

  return replyStream(debate, transcript);
}

/** Re-runs the opponent's reply when the last saved message is the user's (provider failure). */
export async function retryOpponentReply(userId: string, debateId: string): Promise<ReadableStream<Uint8Array>> {
  const { debate, messages } = await requireDebate(userId, debateId);
  if (debate.status !== "active") throw new DebateError("not_active", "This debate has ended.");
  if (messages.at(-1)?.sender !== "user") {
    throw new DebateError("nothing_to_retry", "There's no unanswered message to retry.");
  }
  return replyStream(debate, toTranscript(messages));
}

/** The user ends the debate whenever they choose; it then goes to review. */
export async function endDebate(userId: string, debateId: string): Promise<void> {
  const { debate, messages } = await requireDebate(userId, debateId);
  if (debate.status !== "active") return; // already ended: idempotent
  const userMessages = messages.filter((m) => m.sender === "user").length;
  if (userMessages < MIN_USER_MESSAGES_FOR_REVIEW) {
    throw new DebateError("too_short_to_review", "Make at least one argument before ending the debate.");
  }
  await db()
    .update(schema.debate)
    .set({ status: "completed", completedAt: new Date() })
    .where(and(eq(schema.debate.id, debateId), eq(schema.debate.status, "active")));
}

/**
 * Atomically moves a finished debate to `evaluating`. Returns true only for the one
 * caller that wins the claim, so the evaluator runs at most once at a time.
 */
export async function claimForEvaluation(userId: string, debateId: string): Promise<boolean> {
  const claimed = await db()
    .update(schema.debate)
    .set({ status: "evaluating" })
    .where(
      and(
        eq(schema.debate.id, debateId),
        eq(schema.debate.userId, userId),
        inArray(schema.debate.status, ["completed", "failed"]),
      ),
    )
    .returning({ id: schema.debate.id });
  return claimed.length === 1;
}

export async function setEvaluationStatus(debateId: string, status: "evaluated" | "failed"): Promise<void> {
  await db()
    .update(schema.debate)
    .set({ status })
    .where(and(eq(schema.debate.id, debateId), eq(schema.debate.status, "evaluating")));
}

/** Count of debates a user has started; used by usage limits in slice 3. */
export async function countDebates(userId: string): Promise<number> {
  const [row] = await db()
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.debate)
    .where(eq(schema.debate.userId, userId));
  return row?.n ?? 0;
}
