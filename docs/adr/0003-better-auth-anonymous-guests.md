# 3. Better Auth with anonymous users for guests

Date: 2026-11-30 · Status: proposed (MVP plan question 12; needs João's review)

## Context
Guests must finish a debate and see the report without signing up, and their debates must move to an account if they sign up later (PRD 7). State must live on the server, never in `localStorage`.

## Decision
Better Auth's anonymous plugin. Starting a debate without a session creates a `user` with `isAnonymous = true` and an HttpOnly session cookie (30 days). Debates reference that user. Sign-in methods and the `onLinkAccount` hook that moves debates to the new account come in slice 4. The `user.email` column stays NOT NULL because Better Auth gives anonymous users a generated placeholder address; the PRD's "null if anonymous" is replaced by `isAnonymous`.

## Consequences
One identity model for guests and accounts; isolation is a plain `userId` filter. If the account-link spike in slice 4 fails, fall back to the PRD's `guest_sessions` table design.
