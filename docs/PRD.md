# COUNTERPOINT

## Product Requirements Document — MVP (v1.2)

**Tagline:** Challenge your beliefs. Sharpen your thinking.

**Version:** 1.2 (open-ended conversation; AI mocked during the first build)\
**Initial market:** English\
**Platform:** Responsive web app\
**Model:** Freemium, with a first experience that needs no sign-up\
**Status:** MVP specification

**What changed since v1.1:**

- **Open-ended conversation instead of ~5 rounds.** A debate is about one topic, typed by the user or suggested by the app. The user argues first, the AI rebuts, and they go back and forth until the user decides to end it. Then the user's argument is reviewed. (Sections 4, 5.2, 5.5, 10.4, 13.1, 17.)
- **AI is mocked first.** The first build uses mock responses for each persona, the Thesis Analyzer and the evaluation. Which real model to use for each scenario is a separate research task before the mocks are replaced. (Sections 10, 11.2, 16.)

**What changed in v1.1 (from v1.0):** the stack moves from React + Spring Boot + Supabase Auth to a **TypeScript monolith on Next.js**. Product, UX, evaluation and scope stay the same. Sections 10, 11, 16, 17 and 18 were updated and Appendix A (guide to developing with agents) was added.

---

# 1. Product vision

COUNTERPOINT is an AI debate app that helps people develop critical thinking, build stronger arguments and question their own opinions.

The user states an opinion they hold, chooses an opponent and debates an AI personality. At the end they receive a personalised evaluation: strengths, reasoning errors, poorly supported arguments and opportunities to improve.

The product combines two experiences:

- **Entertainment:** an arena to defend opinions against AI opponents.
- **Self-improvement:** a tool to improve argumentation and critical thinking over time.

The goal is not to help people win arguments, but to teach them to think better, argue rigorously and recognise the limits of their positions.

## 1.1. Value proposition

> Challenge any opinion, debate against different AI personalities, and discover how good your arguments really are.

The user learns by doing: they state an opinion, defend it, meet opposition and discover how to argue better, without studying theory first.

## 1.2. Problem it solves

People hold opinions on politics, technology, society, economics and science, but often:

- Look for information that confirms what they already believe.
- Are not used to defending opinions against opposing arguments.
- Confuse confidence with quality of argument.
- Do not spot fallacies or fragile assumptions.
- Get no objective feedback on how they argue.

COUNTERPOINT creates a space to question one's own convictions without the pressure of a real argument.

---

# 2. Target audience and market

**Initial audience:** people aged 18 to 35 who enjoy discussing ideas, follow current affairs, technology, politics, science and society, listen to podcasts and debates, use AI tools and enjoy interactive experiences.

The product should not be presented as exclusively educational or academic. It should be accessible to anyone curious who wants to test what they believe.

**Market:** launch in English (international reach, debate communities, scalability to other markets). Portuguese and other languages come later.

---

# 3. Product principles

1. **Opinion-first:** the user always starts from their own opinion, not from a generic chatbot.
2. **Challenge, don't agree:** the AI contests and probes weaknesses instead of agreeing.
3. **Learn by doing:** learning comes from the debate and the feedback afterwards.
4. **Intellectual honesty:** the AI acknowledges valid arguments, admits uncertainty and never invents facts.
5. **Progress over winning:** the goal is to improve reasoning, not to collect victories.

---

# 4. Core MVP decisions

| Decision | Choice |
| --- | --- |
| Identity | Opinion Arena + Thinking Coach |
| Initial market | English |
| Platform | Responsive web app (PWA-ready, no reliance on installation) |
| Native apps / voice | Out of MVP |
| Format | Text debate on a single topic, as an open-ended conversation |
| Sign-up | Not required; first debate and report without an account |
| Personalities | 3 |
| Difficulty | Beginner, Intermediate, Expert |
| Length | Until the user ends it (a high safety cap applies) |
| Evaluation | Argument quality and debate outcome assessed separately |
| History | Registered users |
| Monetisation | Freemium, to be validated (no payments in the MVP) |
| **Stack** | **Next.js + TypeScript monolith, Vercel AI SDK, Postgres + Drizzle, auth inside the repository** |
| AI models | Mocked per persona during the first build; real models chosen after a research task |

---

# 5. User experience

## 5.1. Landing page

**Headline:** Challenge your beliefs. Sharpen your thinking.\
**Subheadline:** Put your opinions to the test. Debate AI opponents, challenge your assumptions and discover how to become a better thinker.\
**Primary CTA:** Start a debate · **Secondary CTA:** See how it works

Should include a simple demo, benefits and examples of debatable opinions. Requires no sign-up. Server-side rendered (SSR) for SEO and sharing (Open Graph).

## 5.2. Entering an opinion

The user writes what they believe, or picks a topic the app suggests. Each debate covers that one topic. Examples: "Social media does more harm than good.", "University degrees are becoming obsolete.", "Remote work is better than working in an office."

Interface: text field, topic suggestions, popular opinions and a start button.

**Thesis Analyzer:** before the debate, the AI checks whether the opinion is clear enough. If it is vague ("AI is bad."), it proposes rewordings ("AI will negatively affect employment", "AI should be heavily regulated"…) and the user confirms or rewrites. If it is already clear, the step is skipped.

## 5.3. Choosing the opponent

**The Skeptic** — *Questions everything. Demands evidence.* Questions unsupported claims, asks for examples and evidence, identifies contradictions and implicit assumptions.

**The Devil's Advocate** — *Takes the opposite side. Challenges your perspective.* Deliberately defends the opposite position, raises strong objections and does not easily abandon the assigned position.

**The Fact Checker** — *Focuses on evidence, facts and logical consistency.* Separates facts from opinions, questions unsourced statistics, identifies generalisations and flags what would need independent verification. In the MVP it has **no** Internet access and does not check facts against external sources, and it never presents claims as verified when they were not.

## 5.4. Difficulty

- **Beginner:** simple arguments, accessible language, direct questions.
- **Intermediate:** stronger counter-arguments, probing of assumptions, higher demand for evidence.
- **Expert:** subtle objections, hard-to-spot inconsistencies, greater logical and conceptual rigour.

Difficulty changes how demanding the opponent is, **not** the evaluation yardstick.

## 5.5. Debate interface

Chat interface with: the initial opinion, personality and difficulty, user and AI messages, a text field, a send button and an always-visible "End debate and review" button.

The AI should respond directly to the argument, avoid repetition, introduce new angles, question assumptions, acknowledge valid arguments, adapt to the difficulty and stay in character. If the user makes a solid argument, it acknowledges it and moves to another point, without inventing objections.

**Streaming responses**, so the experience feels alive.

**Flow and length:** the debate is an open-ended conversation about one topic.

1. The user opens with their first argument for the opinion.
2. The AI rebuts in character.
3. The user continues arguing, and the AI rebuts each message.
4. The user ends the debate whenever they want, and their argument is then reviewed.

There is no fixed number of rounds. A per-message length limit applies (initial suggestion: ~1,000 characters, to be tuned), plus a high safety cap on messages per debate (initial suggestion: 20 user messages) to bound cost and abuse; on reaching it the debate ends and goes to review. A review needs at least one user argument.

---

# 6. Evaluation and final report

The most important feature of the product. The evaluation is done by an AI component **independent** of the opponent, which receives the full transcript and applies a structured rubric.

## 6.1. Argumentation Score (0–100)

| Dimension | What it assesses |
| --- | --- |
| Logical Consistency | Coherence and absence of contradictions |
| Evidence Quality | Quality and relevance of evidence |
| Counterargument Handling | Ability to respond to objections |
| Clarity & Structure | Clarity, organisation and precision |
| Intellectual Honesty | Acknowledging uncertainty, limits and the opponent's valid arguments |

Each dimension scores 1–5. **The overall score is computed by the server** (average of the dimensions × 20), not by the model, so it is deterministic and auditable. The scores are AI-generated formative feedback, not an objective measure of intelligence.

## 6.2. Report structure

- **Overall Performance:** overall score and summary.
- **Performance Breakdown:** the five dimensions with an explanation.
- **What You Did Well:** best arguments, with an excerpt, what made them effective and why they were relevant.
- **Where You Struggled:** unsupported claims, inconsistencies, overgeneralisations, weak counter-arguments, unclear reasoning, failure to respond to the opponent. Avoids labelling something a fallacy when the evidence is insufficient.
- **Missed Opportunities:** angles the user could have explored.
- **How to Improve:** concrete rewrites ("Instead of… a stronger argument would be…").
- **Debate Outcome:** *You made the stronger case* / *Your opponent made the stronger case* / *The debate was inconclusive*. Mainly serves entertainment and is not a conclusion about whether the opinion is true.

Whenever possible, the feedback references specific messages (Message 3: strong argument; Message 5: unsupported claim; Message 7: missed counterargument).

**Reasoning quality and debate outcome are separate.** Someone can defend a minority position very well and someone else defend a popular one badly. The product does not reward whoever persuades most, nor whoever defends the opinion the AI considers correct.

## 6.3. Actions after the report

Start another debate, debate the same opinion with another opponent, raise the difficulty, repeat the debate, create an account to save the result.

---

# 7. Authentication and the Guest experience

The user is not required to create an account before trying the product. The app shows value before asking for commitment.

## 7.1. Flow

1. Landing page → *Start a debate* (no account).
2. Opinion input (+ clarification, if needed).
3. Choice of personality and difficulty.
4. Full debate.
5. Full report, no sign-up.
6. Invitation to create an account: *"Your debate is complete. Create a free account to save your results, track your progress and become a stronger thinker."* Options: Google, Apple, email (magic link).

## 7.2. Features without an account

| Feature | Guest |
| --- | --- |
| Opinion, opponent, difficulty, debate | Yes |
| Full report | Yes |
| Start another debate | Subject to the free limit |
| Permanent history, progress, other devices | No |

The report is never placed behind a sign-up form.

## 7.3. Guest Sessions (revised)

Each visitor gets a **server-managed anonymous identity**, with an `HttpOnly`, `Secure`, `SameSite` cookie. Debates are persisted in Postgres and **never depend on `localStorage`**.

**Preferred implementation:** anonymous user through the auth library's *anonymous* plugin (Better Auth). The visitor is a `user` with `isAnonymous = true`. On sign-up, the account-linking callback transfers the debates to the final account. *To be validated against current documentation before committing to it.*

**Alternative (v1.0):** a dedicated `guest_sessions` table, with `debates.guest_session_id` or `debates.user_id` (a `CHECK` constraint for exactly one being set) and an explicit migration on conversion.

Whichever option: expiry of anonymous sessions, rate limiting per IP and per session, and anti-bot protection when creating Guest debates.

## 7.4. Conversion

Conversion happens **after** the visitor has received value.

---

# 8. Features for registered users

- **Home:** main CTA, topic suggestions, last debate, progress summary.
- **Arena:** enter an opinion, choose opponent and difficulty.
- **History:** opinion, opponent, date, Argumentation Score and outcome; open the transcript and evaluation.
- **Progress:** total debates, average score, change over time, best dimensions and dimensions to improve. Simple pattern analysis in v1.
- **Profile:** details, preferences, account management and deletion, logout.

---

# 9. Usage model and monetisation

**Free (initial proposal):** first debate without sign-up; 3 debates per week for registered users; all 3 personalities and 3 levels; basic reports; limited history. Limits will be adjusted based on real AI costs.

**Premium (later phase):** more debates, detailed reports, full history, advanced statistics, pattern analysis, personalised challenges, voice.

**Payments out of the MVP:** the priority is to prove that users come back voluntarily.

---

# 10. AI architecture

Two independent engines: **Debate Engine** and **Evaluation Engine**. All LLM calls go through a single internal layer (`lib/ai`) built on the **Vercel AI SDK**. No API key ever reaches the client.

**Mock first.** The first build runs every engine (Thesis Analyzer, Debate Engine per persona, Evaluation Engine) on mock implementations behind `lib/ai`: canned, persona-specific rebuttals streamed like real output, and a fixed evaluation that satisfies `DebateEvaluationSchema`. The product is built and tested end to end against the mocks. Choosing a real model for each scenario is a separate research task; swapping a mock for a real model then changes only `lib/ai` configuration. The mocks stay as the test double for unit and E2E tests.

## 10.1. Debate Engine

**Receives:** initial opinion, clarified thesis, personality, difficulty, history, last message. **Produces:** a streamed response, consistent with the personality and difficulty.

Personalities are **typed configuration**, independent of the engine:

```ts
export interface OpponentPersona {
  id: "skeptic" | "devils_advocate" | "fact_checker";
  name: string;
  description: string;
  objective: string;
  strategy: string[];
  systemInstructions: string;
}
```

Adding new personalities does not require changing the engine. Difficulty is applied through additional instructions.

**Rules common to all personalities:** never invent facts or statistics; never misrepresent the user's arguments; never agree just to be polite; never reject a valid argument without justification; challenge the reasoning, not the person's identity; the goal is to make people think better, not to win at any cost.

## 10.2. Evaluation Engine

**Receives:** thesis, full transcript, personality, difficulty and rubric. **Produces:** structured output, validated with **Zod** (the same schema serves as contract, validation and TypeScript type). If validation fails, it retries once before returning a controlled error.

```ts
import { z } from "zod";

export const DimensionName = z.enum([
  "logical_consistency",
  "evidence_quality",
  "counterargument_handling",
  "clarity_structure",
  "intellectual_honesty",
]);

export const DebateEvaluationSchema = z.object({
  dimensions: z
    .array(z.object({
      name: DimensionName,
      score: z.number().int().min(1).max(5),
      explanation: z.string(),
    }))
    .length(5),
  strengths: z.array(z.object({
    messageId: z.string(),
    explanation: z.string(),
  })),
  weaknesses: z.array(z.object({
    messageId: z.string(),
    category: z.string(),
    explanation: z.string(),
    suggestedImprovement: z.string(),
  })),
  missedOpportunities: z.array(z.string()),
  overallFeedback: z.string(),
  debateOutcome: z.enum(["USER_STRONGER", "OPPONENT_STRONGER", "INCONCLUSIVE"]),
});
// overallScore = average of the dimensions × 20, computed by the server
```

The evaluator is instructed to: assess only what is in the transcript; favour neither the opponent nor the user; separate opinions from facts; not invent evidence; tie feedback to specific messages; acknowledge uncertainty; not confuse persuasion with reasoning quality; and not use the debate outcome to determine the score.

## 10.3. Overall flow

```text
User Opinion → Thesis Analyzer → Debate Configuration (Persona + Difficulty)
   → Debate Engine (streaming) → Transcript (Postgres)
   → Independent Evaluation Engine (Zod-validated) → Debate Report
```

## 10.4. Cost control

- Limits on message length and a safety cap on messages per debate; focused, controlled prompts.
- Persist responses and results to avoid repeated calls.
- **Idempotent evaluation:** at most one per completed debate (unique constraint on `debate_id`).
- Record tokens and estimated cost per call (`llm_usage`) from day 1.
- A faster, cheaper model for the Debate Engine and Thesis Analyzer; a stronger model for the Evaluation Engine, where the core value lies. The `lib/ai` layer allows switching model or provider without touching product logic.
- Prompt caching and minimal context whenever the provider supports it.

---

# 11. Technical architecture (revised)

## 11.1. Platform

Responsive web app, optimised for desktop and mobile. No native apps in the MVP. May evolve into a PWA, without depending on installation features.

## 11.2. Stack

| Component | Technology |
| --- | --- |
| Framework | **Next.js (App Router) + TypeScript in `strict` mode** |
| UI | Tailwind CSS + shadcn/ui |
| API | Route Handlers and Server Actions (no separate backend) |
| AI | **Vercel AI SDK** (streaming, structured output, swappable provider); mock models per persona until model research is done |
| Validation | **Zod** at every boundary (input, LLM output, env vars) |
| Database | **PostgreSQL** (Neon or Supabase, used only as managed Postgres) |
| ORM / migrations | **Drizzle** (schema and migrations in code) |
| Authentication | **Better Auth** (alternative: Supabase Auth), with anonymous users |
| Email | Resend (magic links and transactional notifications) |
| Rate limiting | Upstash Redis (`@upstash/ratelimit`) |
| Anti-bot | Cloudflare Turnstile at the start of Guest debates |
| Analytics | PostHog |
| Errors | Sentry |
| Tests | Vitest (unit) + Playwright (E2E) |
| CI/CD | GitHub Actions + automatic migrations |
| Hosting | Vercel (previews per PR) |

Data fetching uses Server Components. The chat uses the AI SDK's chat hook. TanStack Query only comes in if a concrete need arises.

## 11.3. Why the stack changed

- **One language and one repository.** Types flow from the database to the UI, the coding agent validates its own work with `tsc` and tests, and the duplicated REST contract (Java DTOs + TS types) disappears.
- **Better agent support.** Next.js and TypeScript are the best-supported target for AI coding tools.
- **The product's core is AI.** Streaming, structured output and provider abstraction come ready-made in the AI SDK, instead of hand-written SSE and JSON Schema validation.
- **Landing page with native SSR/SEO**, instead of a SPA.
- **Less infrastructure:** one deploy, no CORS and no token validation between services.

## 11.4. Repository structure (modular monolith)

```text
src/
  app/                    # routes, layouts, route handlers
  modules/
    identity/             # auth, guests/anonymous users, conversion
    debate/               # lifecycle, messages, ending the debate
    ai-debate-engine/     # thesis analyzer, personas, generation
    evaluation/           # rubric, evaluation, scoring, report
    progress/             # history and statistics
  lib/
    ai/                   # single entry point for LLMs
    db/                   # Drizzle schema, client, migrations
    ratelimit/
    env.ts                # environment variables validated with Zod
e2e/                      # Playwright tests
evals/                    # AI quality fixtures
```

Boundary rule: modules communicate only through the functions exported by their `index.ts`. Billing stays out of the MVP.

## 11.5. Data model

- **user:** id, email (null if anonymous), `isAnonymous`, createdAt.
- **debate:** id, `userId` (anonymous or registered), originalOpinion, clarifiedThesis, personaId, difficulty, status (`active` / `completed` / `evaluating` / `evaluated` / `failed`), createdAt, completedAt.
- **debate\_message:** id, debateId, sender, content, sequenceNumber, createdAt. Unique constraint `(debateId, sequenceNumber)`.
- **debate\_evaluation:** id, debateId (**unique**), dimensions, overallScore, strengths, weaknesses, missedOpportunities, overallFeedback, debateOutcome, createdAt.
- **llm\_usage:** id, debateId, kind (`debate` / `thesis` / `evaluation`), model, tokensIn, tokensOut, estimatedCost, createdAt.

## 11.6. Streaming and long-running tasks

- The user's message is persisted **before** calling the model. The AI's response is persisted at the end of the stream. A provider failure never loses the transcript and allows a *retry*.
- Debate state lives on the server, so it survives a refresh or a closed tab.
- The evaluation runs after the debate ends, with a visible state (`evaluating`). If execution time approaches the platform's limits, it moves to a durable job (Inngest or Trigger.dev). *Check Vercel's current limits before deciding.*

## 11.7. Abuse and operational security

- Rate limit per IP and per identity, tighter for Guests.
- Turnstile before creating a Guest debate; limit of one free debate per session/IP.
- Maximum daily LLM spend budget, with a *kill switch* and an alert.
- Keys and secrets only on the server, validated in `env.ts`.

---

# 12. UX and visual identity

The identity conveys intelligence, confidence and competition. It should not look like a school app or a generic chatbot.

- Modern, minimalist design with personality; strong typography, enough contrast for extended reading, subtle animations.
- Dark-first can work for the arena, as long as legibility comes first.
- Layout adapts to desktop and mobile.

**Signed-in navigation:** Home · Arena · Progress · Profile (history inside Progress or reachable from Home).

---

# 13. MVP scope

## 13.1. Must-have

Landing page · responsive web app · guest sessions · opinion input and topic suggestions · Thesis Analyzer · 3 personalities · 3 difficulty levels · streamed text debate · open-ended conversation with user-controlled end · transcript persistence · Evaluation Engine · full report · sign-up and authentication · Guest → User conversion · history · basic Progress · rate limiting and usage limits · analytics · LLM cost logging.

## 13.2. Out of the MVP

Native apps · voice (STT/TTS) · user-versus-user debates · social feed, comments, followers · leaderboards · public sharing · custom personalities · multiple opponents in the same debate · fact-checking with external sources · Internet search during the debate · adaptive challenges · advanced gamification · payments and premium features.

---

# 14. Safety, privacy and responsible use

The app allows controversial topics to be discussed, but cannot be used to generate instructions for violence, targeted harassment or content that breaks applicable safety rules.

Requirements: protected endpoints; rate limiting for Guests and registered users; protection against abuse of the AI API; validation of all inputs with Zod; secure sessions and tokens; strict data separation between users (every debate query filtered by the authenticated user); account and data deletion; privacy policy and terms; a clear statement that debates and evaluations are AI-generated.

Because the initial market is European, the **GDPR** applies: transparency, data minimisation and the exercise of rights. Do not collect personal data that is not needed to run a debate.

---

# 15. Metrics and validation

- **Activation (primary metric):** % of visitors who complete their first debate. Events: landing viewed → start clicked → opinion submitted → debate started → debate completed → report viewed.
- **Conversion:** % of Guests who create an account (measured **after** the report); % who start a second debate.
- **Retention:** D1 and D7; debates per active user; % who come back after the report; % who repeat a debate.
- **Quality:** debates completed without error; time to first token; perceived usefulness of the report; consistency of evaluations; **average cost per completed debate**.

## 15.1. AI quality tests

Build early (from sprint 3) a set of test debates in `evals/` with varied opinions and argument quality. Check that:

- the AI does not systematically agree with the user (sycophancy test);
- the personalities are distinct and the difficulty is consistent;
- the evaluation tells strong arguments from weak ones;
- the score does not depend on how popular the opinion is;
- the AI does not invent sources or statistics;
- the report is specific and useful.

An AI evaluation is a formative estimate, not a scientific measurement.

---

# 16. Development roadmap

Initial estimate: 8–10 weeks for a first working version, built solo with coding agents. The unified stack should reduce friction, but the timeline can only be adjusted with real data.

**Sprint 1 — Foundation:** Next.js + strict TS scaffold, Tailwind/shadcn, Drizzle + Postgres, `env.ts`, CI (lint, typecheck, Vitest, Playwright), Vercel deploy, landing page.\
*Outcome:* app deployed with CI and a database.

**Sprint 2 — Debate Creation:** opinion form, suggestions, Thesis Analyzer, personality and difficulty choice, debate entities and actions, anonymous identity and secure cookie.\
*Outcome:* the user can set up a debate.

**Sprint 3 — Debate Engine:** `lib/ai` layer with mock models, 3 personas as typed configuration, streaming, conversation until the user ends it, chat interface, persistence, error handling and retry, rate limiting and Turnstile, `llm_usage`, **first quality fixtures in `evals/`**.\
*Outcome:* a complete debate with AI.

**Sprint 4 — Evaluation Engine:** rubric, evaluator prompts, Zod output, server-computed score, feedback tied to messages, visual report, idempotency, consistency tests.\
*Outcome:* full report.

**Sprint 5 — Accounts & Progress:** authentication, anonymous → account conversion, history, Progress, Profile, usage limits, analytics.\
*Outcome:* accounts, history and progress.

**Sprint 6 — Testing & Beta:** E2E for the acceptance criteria, responsiveness, security, AI quality, costs and latency, UX fixes, production, closed beta with 30–50 users.\
*Outcome:* MVP with real users.

---

# 17. Acceptance criteria

The MVP is working when a user can:

1. Reach the landing page without an account.
2. Start a debate and enter an opinion.
3. Clarify the thesis, if needed.
4. Choose personality and difficulty.
5. Take part in a text debate, with streamed responses.
6. Argue back and forth with the AI and end the debate whenever they choose.
7. Receive a report with a score, strengths, weaknesses and suggestions.
8. Create an account after the report.
9. See the debate saved automatically to the account.
10. Browse history and previous results.
11. Start a new debate.

In addition:

- Usage limits are enforced on the server.
- The debate survives an accidental refresh.
- Data of different users is isolated.
- Failures of the AI service do not lose the transcript.
- The report is generated only once per completed debate.
- It works correctly on desktop and mobile.
- **Each criterion above has at least one Playwright test** that passes in CI.

---

# 18. Main risks

| Risk | Mitigation |
| --- | --- |
| AI quality (repetitive debates, unhelpful feedback) | Invested prompts, fixtures in `evals/`, separate engines, validation of evaluations |
| AI costs and abuse of the free tier | Limits, Turnstile, daily budget with kill switch, `llm_usage`, models per task |
| Retention (one debate and never again) | Valuable report, suggestions for new debates, history, progress |
| Differentiation ("just another chatbot") | Integrated experience, distinct personalities, evaluation quality, progress over time |
| False sense of objectivity | Transparent criteria, visible limitations, separating argument quality from outcome |
| **Quality of agent-generated code** | Appendix A guardrails, strict TS, E2E, review of every diff, no-touch zones |
| **Dependence on recent libraries (anonymous auth, AI SDK)** | Validate current docs at the start, keep `lib/ai` and `modules/identity` isolated and easy to swap |

---

# 19. Differentiation and future evolution

1. **Personal Opinion Stress Testing:** the user tests opinions they already hold, not random topics.
2. **Detailed Argument Analysis:** specific feedback, tied to concrete parts of the debate.
3. **Longitudinal Thinking Improvement:** patterns in how each person argues ("You often make strong claims but struggle to support them with concrete evidence.").

**After the MVP:** *Engagement* (voice, daily challenges, new opponents) → *Intelligence* (fact-checking with sources, pattern detection, adaptive difficulty) → *Community* (public challenges, sharing, leaderboards) → *Native Mobile*. These phases depend on the MVP's results and are not commitments.

---

# 20. Final MVP definition

The COUNTERPOINT MVP is a responsive web app, in English, where any visitor can enter an opinion, choose an AI opponent and take part in a written debate without creating an account. There are three personalities (The Skeptic, The Devil's Advocate, The Fact Checker) and three difficulty levels. At the end, the user receives a full report that evaluates their argumentation, identifies strengths and weaknesses and suggests concrete improvements. Only then are they invited to create an account to save debates, browse history and track progress.

It is built as a modular monolith on **Next.js, TypeScript, the Vercel AI SDK, PostgreSQL and Drizzle**, with two independent AI engines: one to run debates and another to evaluate them.

The MVP does not include voice, native apps, social features, payments or advanced fact-checking.

**The launch validates three hypotheses:**

1. People want to test their opinions against AI opponents.
2. The quality of the debate and the report is high enough to create value.
3. Users want to come back to test other opinions and improve their argumentation.

**Success is not measured by debates started, but by how many people finish a debate, find the feedback useful and come back for another.**

---

# Appendix A — Guide to developing with agents

## A.1. Minimum content of the agent instructions file

- Product vision in 5 lines and the principles from section 3.
- Module map and the boundary rule (import only via `index.ts`).
- Commands: `dev`, `typecheck`, `lint`, `test`, `test:e2e`, `db:migrate`.
- Rules: strict TS, no `any`; Zod at every boundary; every LLM call goes through `lib/ai`; no keys on the client; schema changes only through Drizzle migrations.
- **No-touch zones without human review:** `modules/identity`, `lib/ratelimit`, the anonymous → account migration, `env.ts`.
- Definition of "done": typecheck + lint + tests + relevant E2E passing.

## A.2. Guardrails

1. Plan first, implement later. One small branch per sprint item.
2. Turn the acceptance criteria into Playwright tests from the start.
3. Review every diff; ask for simplifications when the agent over-engineers.
4. Run the `evals/` fixtures whenever a prompt changes, to catch silent regressions (sycophancy, indistinct personas).
5. Do not let the agent change the rubric, persona prompts or cost limits without reviewing the diff.
6. Check current versions and documentation for auth, the AI SDK and platform limits before pinning them.
