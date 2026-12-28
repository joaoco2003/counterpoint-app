import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { PageLoading } from "@/components/page-loading";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DIFFICULTIES, PERSONAS } from "@/modules/ai-debate-engine";
import { DIMENSION_LABELS, getOrCreateReport, OUTCOME_LABELS } from "@/modules/evaluation";
import { getViewer } from "@/modules/identity";

export const metadata: Metadata = { title: "Your debate report" };

export default function ReportPage(props: PageProps<"/debate/[id]/report">) {
  return (
    <Suspense fallback={<PageLoading label="Preparing your report…" />}>
      <ReportPageContent {...props} />
    </Suspense>
  );
}

async function ReportPageContent(props: PageProps<"/debate/[id]/report">) {
  const { id } = await props.params;
  const viewer = await getViewer();
  if (!viewer) notFound();
  const report = await getOrCreateReport(viewer.userId, id);

  if (report.state === "not_found") notFound();
  if (report.state === "not_ready") redirect(`/debate/${id}`);

  const { debate, messages } = report.debate;
  const persona = PERSONAS[debate.personaId];

  if (report.state !== "ready") {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-16">
        {report.state === "pending" && <AutoRefresh />}
        <h1 className="text-2xl font-semibold">
          {report.state === "pending" ? "Your report is being prepared" : "We couldn't finish your report"}
        </h1>
        <p className="text-muted">
          {report.state === "pending"
            ? "This usually takes a few seconds. The page updates by itself."
            : "Your debate is saved. Refresh the page to try generating the report again."}
        </p>
        <Link href={`/debate/${id}/report`} className="self-start font-semibold text-accent hover:underline">
          Refresh
        </Link>
      </div>
    );
  }

  const { evaluation } = report;
  const messageText = new Map(messages.map((m) => [String(m.sequenceNumber), m.content]));
  const excerpt = (messageId: string) => {
    const text = messageText.get(messageId) ?? "";
    return text.length > 160 ? `${text.slice(0, 160)}…` : text;
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-12 px-4 py-10 sm:py-16">
      <header className="flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wide text-muted">Debate report</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">&ldquo;{debate.clarifiedThesis}&rdquo;</h1>
        <p className="text-sm text-muted">
          vs {persona.name} · {DIFFICULTIES[debate.difficulty].label} ·{" "}
          {messages.filter((m) => m.sender === "user").length} of your messages
        </p>
      </header>

      <section
        aria-labelledby="overall"
        className="grid gap-6 rounded-lg border border-border bg-surface p-6 sm:grid-cols-[auto_1fr]"
      >
        <div className="flex flex-col items-start">
          <h2 id="overall" className="text-sm font-semibold text-muted">
            Argumentation Score
          </h2>
          <p className="text-6xl font-semibold tabular-nums text-accent" data-testid="overall-score">
            {evaluation.overallScore}
          </p>
          <p className="text-xs text-muted">out of 100</p>
        </div>
        <div className="flex flex-col gap-3">
          <p className="font-semibold" data-testid="debate-outcome">
            {OUTCOME_LABELS[evaluation.debateOutcome]}
          </p>
          <p className="text-muted">{evaluation.overallFeedback}</p>
          <p className="text-xs text-muted">
            The outcome is about this debate, not whether your opinion is true. Your score measures reasoning quality,
            not persuasion.
          </p>
        </div>
      </section>

      <section aria-labelledby="breakdown" className="flex flex-col gap-4">
        <h2 id="breakdown" className="text-xl font-semibold">
          Performance breakdown
        </h2>
        <ul className="flex flex-col gap-4">
          {evaluation.dimensions.map((dimension) => (
            <li key={dimension.name} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-semibold">{DIMENSION_LABELS[dimension.name]}</span>
                <span className="tabular-nums text-muted">{dimension.score} / 5</span>
              </div>
              <div
                className="h-2 rounded-full bg-surface-raised"
                role="meter"
                aria-valuemin={1}
                aria-valuemax={5}
                aria-valuenow={dimension.score}
                aria-label={DIMENSION_LABELS[dimension.name]}
              >
                <div className="h-2 rounded-full bg-accent" style={{ width: `${(dimension.score / 5) * 100}%` }} />
              </div>
              <p className="text-sm text-muted">{dimension.explanation}</p>
            </li>
          ))}
        </ul>
      </section>

      {evaluation.strengths.length > 0 && (
        <section aria-labelledby="strengths" className="flex flex-col gap-4">
          <h2 id="strengths" className="text-xl font-semibold">
            What you did well
          </h2>
          {evaluation.strengths.map((s) => (
            <article
              key={`s-${s.messageId}`}
              className="rounded-lg border border-border border-l-success border-l-4 bg-surface p-4"
            >
              <p className="text-xs text-muted">Message {s.messageId}</p>
              <blockquote className="mt-1 italic">&ldquo;{excerpt(s.messageId)}&rdquo;</blockquote>
              <p className="mt-2 text-sm text-muted">{s.explanation}</p>
            </article>
          ))}
        </section>
      )}

      {evaluation.weaknesses.length > 0 && (
        <section aria-labelledby="struggles" className="flex flex-col gap-4">
          <h2 id="struggles" className="text-xl font-semibold">
            Where you struggled
          </h2>
          {evaluation.weaknesses.map((w) => (
            <article
              key={`w-${w.messageId}-${w.category}`}
              className="rounded-lg border border-border border-l-danger border-l-4 bg-surface p-4"
            >
              <p className="text-xs text-muted">
                Message {w.messageId} · {w.category.replaceAll("_", " ")}
              </p>
              <blockquote className="mt-1 italic">&ldquo;{excerpt(w.messageId)}&rdquo;</blockquote>
              <p className="mt-2 text-sm text-muted">{w.explanation}</p>
              <p className="mt-3 text-sm">
                <span className="font-semibold text-accent">How to improve: </span>
                {w.suggestedImprovement}
              </p>
            </article>
          ))}
        </section>
      )}

      {evaluation.missedOpportunities.length > 0 && (
        <section aria-labelledby="missed" className="flex flex-col gap-3">
          <h2 id="missed" className="text-xl font-semibold">
            Missed opportunities
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-muted">
            {evaluation.missedOpportunities.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="next" className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6">
        <h2 id="next" className="text-xl font-semibold">
          What next?
        </h2>
        <div className="flex flex-wrap gap-3">
          <Link
            href={{ pathname: "/debate/new", query: { opinion: debate.clarifiedThesis } }}
            className="rounded-md bg-accent px-4 py-2 font-semibold text-accent-ink hover:brightness-110"
          >
            Debate this again
          </Link>
          <Link
            href="/debate/new"
            className="rounded-md border border-border px-4 py-2 font-semibold hover:border-accent"
          >
            Start a new debate
          </Link>
        </div>
        {viewer.isAnonymous && (
          <p className="text-sm text-muted">
            Your debate is complete. Soon you&apos;ll be able to create a free account to save your results and track
            your progress.
          </p>
        )}
      </section>
    </div>
  );
}
