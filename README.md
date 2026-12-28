# Counterpoint

**Challenge your beliefs. Sharpen your thinking.**

Counterpoint is a web app that argues with you. You state an opinion, pick an opponent and a difficulty, and defend your position in a conversation. When you decide to stop, you get a report on how well you argued, based on your reasoning and not on whether you "won".

![Debate report](docs/images/report.png)

> **Status:** work in progress. The full guest flow works end to end, but the AI is still a deterministic mock behind a single interface. Real models come next.

## What works today

- **Three opponents:** the Skeptic, the Devil's Advocate and the Fact Checker, each with three difficulty levels.
- **Opinion check:** vague opinions ("AI is bad") get sharper alternatives before the debate starts.
- **Streamed replies**, with a retry that never loses what you wrote.
- **A report** with five scored dimensions, strengths, weaknesses and missed opportunities, tied to your messages.
- **No sign-up:** guests get an anonymous session, and nobody else can open their debates.

![A debate in progress](docs/images/debate.png)

## Stack

TypeScript (strict), Next.js 16, React 19, PostgreSQL, Drizzle ORM, Better Auth, Zod, Tailwind CSS, Vitest, Playwright and GitHub Actions.

## How it's built

It's a modular monolith. Modules only talk to each other through their `index.ts`, and ESLint enforces it.

```
src/app/                      routes, server actions and route handlers (thin)
src/modules/identity          anonymous guests and sessions
src/modules/debate            debate lifecycle, messages and limits
src/modules/ai-debate-engine  personas, difficulty and opponent replies
src/modules/evaluation        rubric, output contract and scoring
src/lib/ai                    the only door to AI engines (mocked for now)
src/lib/db                    schema, client and usage tracking
```

A few decisions worth a look:

- **The user's message is saved before the reply is requested**, so a failed reply can be retried. A row lock stops two tabs from posting at the same time.
- **Each debate gets one evaluation.** An atomic status change picks a single request to run the evaluator, and a unique constraint backs it up.
- **AI output isn't trusted.** It's validated with Zod and retried once, and the server calculates the final score.
- **Debates are private by query.** Every read filters by the visitor's id, so someone else's debate is simply "not found".

The reasoning behind the bigger choices is in [`docs/adr`](docs/adr), the vocabulary in [`CONTEXT.md`](CONTEXT.md) and the product spec in [`docs/PRD.md`](docs/PRD.md).

## Run it locally

You need Node 22+, pnpm 10 and PostgreSQL 16.

```bash
pnpm install
cp .env.example .env.local    # then set DATABASE_URL and BETTER_AUTH_SECRET
createdb counterpoint && createdb counterpoint_test
pnpm db:migrate
pnpm dev                      # http://localhost:3000
```

## Tests

```bash
pnpm typecheck && pnpm lint
pnpm test        # unit and integration tests, against a real Postgres
pnpm test:e2e    # Playwright on desktop and mobile, against a production build
```

## Next

1. Connect real models for the opponents and the evaluator
2. Rate limits and cost limits
3. Optional accounts that keep a guest's debates
