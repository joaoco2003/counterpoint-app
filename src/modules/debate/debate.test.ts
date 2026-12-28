import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { db, schema } from "@/lib/db";
import { createTestUser, readStream } from "../../../test/helpers";
import {
  createDebate,
  DebateError,
  endDebate,
  getDebate,
  MAX_MESSAGE_CHARS,
  MAX_USER_MESSAGES,
  retryOpponentReply,
  sendUserMessage,
} from ".";

const setup = {
  originalOpinion: "Remote work is better.",
  clarifiedThesis: "Remote work is better than working in an office.",
  personaId: "skeptic" as const,
  difficulty: "intermediate" as const,
};

let userId: string;
let debateId: string;

beforeEach(async () => {
  userId = await createTestUser();
  debateId = await createDebate(userId, setup);
});

describe("debate conversation", () => {
  it("starts active with no messages; the user argues first", async () => {
    const found = await getDebate(userId, debateId);
    expect(found?.debate.status).toBe("active");
    expect(found?.messages).toEqual([]);
  });

  it("saves the user's argument and the streamed rebuttal in order", async () => {
    const reply = await readStream(await sendUserMessage(userId, debateId, "Commuting wastes time."));
    const { messages } = (await getDebate(userId, debateId))!;
    expect(messages.map((m) => [m.sequenceNumber, m.sender])).toEqual([
      [1, "user"],
      [2, "opponent"],
    ]);
    expect(messages[1]?.content).toBe(reply.trim());
  });

  it("records an llm_usage row for each reply", async () => {
    await readStream(await sendUserMessage(userId, debateId, "Commuting wastes time."));
    const rows = await db().select().from(schema.llmUsage).where(eq(schema.llmUsage.debateId, debateId));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ kind: "debate", model: "mock-skeptic" });
  });

  it("rejects empty and over-long messages", async () => {
    await expect(sendUserMessage(userId, debateId, "   ")).rejects.toMatchObject({ code: "invalid_message" });
    await expect(sendUserMessage(userId, debateId, "x".repeat(MAX_MESSAGE_CHARS + 1))).rejects.toBeInstanceOf(
      DebateError,
    );
  });

  it("keeps the user's message if the reply never arrives, and lets them retry", async () => {
    // Simulate a provider failure: user message saved, stream abandoned unread.
    await sendUserMessage(userId, debateId, "First point.").then((s) => s.cancel());
    await new Promise((r) => setTimeout(r, 20));
    const before = (await getDebate(userId, debateId))!.messages;
    expect(before.at(-1)?.sender).toBe("user");
    await expect(sendUserMessage(userId, debateId, "Second point.")).rejects.toMatchObject({ code: "awaiting_reply" });

    await readStream(await retryOpponentReply(userId, debateId));
    const after = (await getDebate(userId, debateId))!.messages;
    expect(after.map((m) => m.sender)).toEqual(["user", "opponent"]);
  });

  it("ends only when the user chooses, after at least one argument", async () => {
    await expect(endDebate(userId, debateId)).rejects.toMatchObject({ code: "too_short_to_review" });
    await readStream(await sendUserMessage(userId, debateId, "My argument."));
    await endDebate(userId, debateId);
    await endDebate(userId, debateId); // idempotent
    const { debate } = (await getDebate(userId, debateId))!;
    expect(debate.status).toBe("completed");
    expect(debate.completedAt).toBeInstanceOf(Date);
    await expect(sendUserMessage(userId, debateId, "Too late.")).rejects.toMatchObject({ code: "not_active" });
  });

  it("ends automatically at the safety cap", async () => {
    for (let i = 0; i < MAX_USER_MESSAGES; i++) {
      await readStream(await sendUserMessage(userId, debateId, `Point ${i + 1}.`));
    }
    const { debate, messages } = (await getDebate(userId, debateId))!;
    expect(messages).toHaveLength(MAX_USER_MESSAGES * 2);
    expect(debate.status).toBe("completed");
  });

  it("never shows one user's debate to another (PRD 14)", async () => {
    const stranger = await createTestUser();
    expect(await getDebate(stranger, debateId)).toBeNull();
    await expect(sendUserMessage(stranger, debateId, "Hijack")).rejects.toMatchObject({ code: "not_found" });
    await expect(endDebate(stranger, debateId)).rejects.toMatchObject({ code: "not_found" });
  });
});
