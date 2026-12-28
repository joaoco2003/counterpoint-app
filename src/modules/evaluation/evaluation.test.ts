import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db, schema } from "@/lib/db";
import { createDebate, endDebate, sendUserMessage } from "@/modules/debate";
import { createTestUser, readStream } from "../../../test/helpers";
import { computeOverallScore, getOrCreateReport } from ".";

async function finishedDebate() {
  const userId = await createTestUser();
  const debateId = await createDebate(userId, {
    originalOpinion: "Cities should ban cars.",
    clarifiedThesis: "Cities should ban cars from their centres.",
    personaId: "fact_checker",
    difficulty: "expert",
  });
  await readStream(await sendUserMessage(userId, debateId, "Because air pollution kills thousands every year."));
  await readStream(await sendUserMessage(userId, debateId, "Fair point, but even so the health data is clear."));
  await endDebate(userId, debateId);
  return { userId, debateId };
}

describe("report generation", () => {
  it("is not available while the debate is active", async () => {
    const userId = await createTestUser();
    const debateId = await createDebate(userId, {
      originalOpinion: "x is y",
      clarifiedThesis: "Homework should be abolished in primary schools.",
      personaId: "skeptic",
      difficulty: "beginner",
    });
    expect((await getOrCreateReport(userId, debateId)).state).toBe("not_ready");
  });

  it("produces a validated report with a server-computed score", async () => {
    const { userId, debateId } = await finishedDebate();
    const report = await getOrCreateReport(userId, debateId);
    expect(report.state).toBe("ready");
    if (report.state !== "ready") return;
    expect(report.evaluation.overallScore).toBe(computeOverallScore(report.evaluation.dimensions));
    expect(report.debate.debate.status).toBe("evaluated");
  });

  it("generates the report exactly once, even with concurrent requests", async () => {
    const { userId, debateId } = await finishedDebate();
    const results = await Promise.all([1, 2, 3].map(() => getOrCreateReport(userId, debateId)));
    expect(results.some((r) => r.state === "ready")).toBe(true);
    const again = await getOrCreateReport(userId, debateId);
    expect(again.state).toBe("ready");

    const rows = await db()
      .select()
      .from(schema.debateEvaluation)
      .where(eq(schema.debateEvaluation.debateId, debateId));
    expect(rows).toHaveLength(1);
    const usage = await db().select().from(schema.llmUsage).where(eq(schema.llmUsage.debateId, debateId));
    expect(usage.filter((u) => u.kind === "evaluation")).toHaveLength(1);
  });

  it("hides another user's report", async () => {
    const { debateId } = await finishedDebate();
    const stranger = await createTestUser();
    expect((await getOrCreateReport(stranger, debateId)).state).toBe("not_found");
  });
});
