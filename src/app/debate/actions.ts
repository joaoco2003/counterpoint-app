"use server";

import { redirect } from "next/navigation";
import type { ThesisAnalysis } from "@/lib/ai";
import { recordLlmUsage } from "@/lib/db/usage";
import { analyzeThesis } from "@/modules/ai-debate-engine";
import { DebateError, createDebate, endDebate, OpinionSchema, NewDebateSchema } from "@/modules/debate";
import { ensureViewer, getViewer } from "@/modules/identity";

export type AnalyzeResult = { ok: true; analysis: ThesisAnalysis } | { ok: false; error: string };

/** Thesis Analyzer step (PRD 5.2). */
export async function analyzeOpinionAction(opinion: string): Promise<AnalyzeResult> {
  const parsed = OpinionSchema.safeParse(opinion);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid opinion." };
  const { result, usage } = await analyzeThesis(parsed.data);
  await recordLlmUsage("thesis", usage);
  return { ok: true, analysis: result };
}

export type StartResult = { ok: false; error: string };

/** Creates the debate for the current visitor (anonymous if needed) and opens it. */
export async function startDebateAction(input: unknown): Promise<StartResult> {
  const parsed = NewDebateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid debate setup." };
  const viewer = await ensureViewer();
  const id = await createDebate(viewer.userId, parsed.data);
  redirect(`/debate/${id}`);
}

export type EndResult = { ok: false; error: string };

/** The user ends the debate; it goes straight to review. */
export async function endDebateAction(debateId: string): Promise<EndResult> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Your session has expired. Start a new debate." };
  try {
    await endDebate(viewer.userId, debateId);
  } catch (error) {
    if (error instanceof DebateError) return { ok: false, error: error.message };
    throw error;
  }
  redirect(`/debate/${debateId}/report`);
}
