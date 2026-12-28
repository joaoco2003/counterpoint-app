"use client";

import { useState, useTransition } from "react";
import type { ThesisAnalysis } from "@/lib/ai/types";
import { analyzeOpinionAction, startDebateAction } from "../actions";

type PersonaOption = {
  id: "skeptic" | "devils_advocate" | "fact_checker";
  name: string;
  tagline: string;
  description: string;
};
type DifficultyOption = { id: "beginner" | "intermediate" | "expert"; label: string; description: string };

interface Props {
  initialOpinion: string;
  maxOpinionChars: number;
  topics: string[];
  personas: PersonaOption[];
  difficulties: DifficultyOption[];
}

type Step = { name: "opinion" } | { name: "clarify"; analysis: ThesisAnalysis } | { name: "opponent"; thesis: string };

export function NewDebateFlow({ initialOpinion, maxOpinionChars, topics, personas, difficulties }: Props) {
  const [opinion, setOpinion] = useState(initialOpinion);
  const [step, setStep] = useState<Step>({ name: "opinion" });
  const [personaId, setPersonaId] = useState<PersonaOption["id"]>("skeptic");
  const [difficulty, setDifficulty] = useState<DifficultyOption["id"]>("intermediate");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submitOpinion(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await analyzeOpinionAction(opinion);
      if (!result.ok) return setError(result.error);
      if (result.analysis.status === "clear") setStep({ name: "opponent", thesis: result.analysis.thesis });
      else setStep({ name: "clarify", analysis: result.analysis });
    });
  }

  function start() {
    if (step.name !== "opponent") return;
    setError(null);
    startTransition(async () => {
      const result = await startDebateAction({
        originalOpinion: opinion,
        clarifiedThesis: step.thesis,
        personaId,
        difficulty,
      });
      // On success the action redirects; we only get here on a validation error.
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <ol className="flex gap-2 text-xs font-medium text-muted" aria-label="Progress">
        <li className={step.name !== "opponent" ? "text-accent" : ""}>1. Your opinion</li>
        <li aria-hidden>·</li>
        <li className={step.name === "opponent" ? "text-accent" : ""}>2. Your opponent</li>
      </ol>

      {step.name === "opinion" && (
        <form onSubmit={submitOpinion} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="opinion" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              What do you believe?
            </label>
            <p className="text-muted">Write an opinion you&apos;re willing to defend. One claim, one sentence.</p>
          </div>
          <textarea
            id="opinion"
            name="opinion"
            value={opinion}
            onChange={(e) => setOpinion(e.target.value)}
            maxLength={maxOpinionChars}
            rows={3}
            required
            placeholder="e.g. Remote work is better than working in an office."
            className="w-full resize-none rounded-lg border border-border bg-surface p-4 text-lg placeholder:text-muted/60 focus:border-accent focus:outline-none"
          />
          <div className="flex flex-col gap-2">
            <p className="text-sm text-muted">Or pick one:</p>
            <ul className="flex flex-wrap gap-2">
              {topics.map((topic) => (
                <li key={topic}>
                  <button
                    type="button"
                    onClick={() => setOpinion(topic)}
                    className="rounded-full border border-border px-3 py-1.5 text-sm hover:border-accent"
                  >
                    {topic}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={pending || opinion.trim().length < 3}
            className="self-start rounded-md bg-accent px-5 py-3 font-semibold text-accent-ink hover:brightness-110 disabled:opacity-50"
          >
            {pending ? "Checking…" : "Continue"}
          </button>
        </form>
      )}

      {step.name === "clarify" && (
        <section className="flex flex-col gap-5" aria-labelledby="clarify-heading">
          <div className="flex flex-col gap-2">
            <h1 id="clarify-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Let&apos;s sharpen that
            </h1>
            <p className="text-muted">
              <span className="text-foreground">&ldquo;{step.analysis.thesis}&rdquo;</span> {step.analysis.reason}
            </p>
          </div>
          <ul className="flex flex-col gap-3">
            {step.analysis.suggestions.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => setStep({ name: "opponent", thesis: suggestion })}
                  className="w-full rounded-lg border border-border bg-surface p-4 text-left hover:border-accent"
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setStep({ name: "opinion" })}
            className="self-start text-sm font-semibold text-accent hover:underline"
          >
            Rewrite it myself
          </button>
        </section>
      )}

      {step.name === "opponent" && (
        <section className="flex flex-col gap-8" aria-labelledby="opponent-heading">
          <div className="flex flex-col gap-2">
            <h1 id="opponent-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Choose your opponent
            </h1>
            <p className="text-muted">
              You&apos;ll defend: <span className="text-foreground">&ldquo;{step.thesis}&rdquo;</span>{" "}
              <button
                type="button"
                onClick={() => setStep({ name: "opinion" })}
                className="font-semibold text-accent hover:underline"
              >
                Change
              </button>
            </p>
          </div>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 font-semibold">Opponent</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {personas.map((persona) => (
                <label
                  key={persona.id}
                  className="flex cursor-pointer flex-col gap-2 rounded-lg border border-border bg-surface p-4 has-[:checked]:border-accent has-[:checked]:bg-surface-raised has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent"
                >
                  <input
                    type="radio"
                    name="persona"
                    value={persona.id}
                    checked={personaId === persona.id}
                    onChange={() => setPersonaId(persona.id)}
                    className="sr-only"
                  />
                  <span className="font-semibold">{persona.name}</span>
                  <span className="text-sm text-accent">{persona.tagline}</span>
                  <span className="text-sm text-muted">{persona.description}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 font-semibold">Difficulty</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {difficulties.map((level) => (
                <label
                  key={level.id}
                  className="flex cursor-pointer flex-col gap-1 rounded-lg border border-border bg-surface p-4 has-[:checked]:border-accent has-[:checked]:bg-surface-raised has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent"
                >
                  <input
                    type="radio"
                    name="difficulty"
                    value={level.id}
                    checked={difficulty === level.id}
                    onChange={() => setDifficulty(level.id)}
                    className="sr-only"
                  />
                  <span className="font-semibold">{level.label}</span>
                  <span className="text-sm text-muted">{level.description}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={start}
            disabled={pending}
            className="self-start rounded-md bg-accent px-5 py-3 font-semibold text-accent-ink hover:brightness-110 disabled:opacity-50"
          >
            {pending ? "Setting up…" : "Start the debate"}
          </button>
        </section>
      )}
    </div>
  );
}
