# 1. Next.js + TypeScript modular monolith

Date: 2026-11-30 · Status: accepted (PRD v1.1, section 11)

## Context
A solo developer builds the MVP with coding agents. The product's core is AI streaming and structured output, plus an SEO-friendly landing page.

## Decision
One Next.js (App Router, Next 16) repository in strict TypeScript. Route Handlers and Server Actions instead of a separate backend. Code is split into modules under `src/modules/*` that talk only through their `index.ts` (enforced by ESLint). Cache Components (the Next 16 default) stays on, so runtime-data pages render inside `<Suspense>`.

## Consequences
Types flow from the database to the UI and agents can verify their own work with `tsc` and tests. Moving a module out later stays possible because its surface is its `index.ts`.
