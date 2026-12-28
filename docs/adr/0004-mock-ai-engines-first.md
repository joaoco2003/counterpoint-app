# 4. Mock AI engines first, behind one interface

Date: 2026-11-30 · Status: accepted (João, 2026-11-25)

## Context
Which model to use for each job (Thesis Analyzer, each persona, evaluator) needs research. The product should be built and tested end to end before that.

## Decision
`src/lib/ai` defines `AiEngines` (`analyzeThesis`, `streamRebuttal`, `evaluate`) and is the only door to AI. The only implementation today is a deterministic mock: persona-specific rebuttals that quote the user, streamed word by word; a Thesis Analyzer that flags bare verdicts; and an evaluator that scores the user's messages with transparent heuristics and returns output in the exact `DebateEvaluationSchema` shape. The evaluation module validates that output with Zod and retries once, as it will for a real model. Every call records an `llm_usage` row (cost 0 for mocks).

The Vercel AI SDK named in the PRD is not installed yet; it arrives with the first real implementation of `AiEngines`.

## Consequences
Swapping in real models changes only `src/lib/ai` and `AI_MODE`. The mocks remain the test double, so tests never call a paid API.
