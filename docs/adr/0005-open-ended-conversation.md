# 5. Open-ended conversation instead of fixed rounds

Date: 2026-11-30 · Status: accepted (João, 2026-11-25; PRD v1.2)

## Decision
A debate is one topic. The user argues first, the persona rebuts each argument, and the conversation continues until the user ends it. A safety cap of 20 arguments (`MAX_USER_MESSAGES`) ends it automatically. A debate needs at least one argument to be reviewed. Messages are capped at 1,000 characters.

The user's message is saved before the opponent is asked to reply; the reply is saved when its stream ends. If a reply fails, the user can retry it, and nothing they wrote is lost. Only one unanswered argument can exist at a time.
