import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/* ---------------------------------------------------------------------------
 * Better Auth tables (user, session, account, verification).
 * Shapes follow Better Auth's core schema plus the anonymous plugin's
 * `isAnonymous` column. Owned by modules/identity: human review required.
 * ------------------------------------------------------------------------- */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  // Anonymous users get a generated placeholder address from Better Auth.
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  isAnonymous: boolean("is_anonymous").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------------------------------------------------------------------------
 * Product tables (PRD section 11.5).
 * ------------------------------------------------------------------------- */

export const personaId = pgEnum("persona_id", ["skeptic", "devils_advocate", "fact_checker"]);
export const difficulty = pgEnum("difficulty", ["beginner", "intermediate", "expert"]);
export const debateStatus = pgEnum("debate_status", ["active", "completed", "evaluating", "evaluated", "failed"]);
export const messageSender = pgEnum("message_sender", ["user", "opponent"]);
export const llmUsageKind = pgEnum("llm_usage_kind", ["debate", "thesis", "evaluation"]);
export const debateOutcome = pgEnum("debate_outcome", ["USER_STRONGER", "OPPONENT_STRONGER", "INCONCLUSIVE"]);

export const debate = pgTable(
  "debate",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    originalOpinion: text("original_opinion").notNull(),
    clarifiedThesis: text("clarified_thesis").notNull(),
    personaId: personaId("persona_id").notNull(),
    difficulty: difficulty("difficulty").notNull(),
    status: debateStatus("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [index("debate_user_id_created_at_idx").on(t.userId, t.createdAt)],
);

export const debateMessage = pgTable(
  "debate_message",
  {
    id: text("id").primaryKey(),
    debateId: text("debate_id")
      .notNull()
      .references(() => debate.id, { onDelete: "cascade" }),
    sender: messageSender("sender").notNull(),
    content: text("content").notNull(),
    sequenceNumber: integer("sequence_number").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("debate_message_debate_seq_uq").on(t.debateId, t.sequenceNumber),
    check("debate_message_seq_positive", sql`${t.sequenceNumber} >= 1`),
  ],
);

export const debateEvaluation = pgTable("debate_evaluation", {
  id: text("id").primaryKey(),
  // Unique: at most one evaluation per debate (PRD 10.4, idempotent evaluation).
  debateId: text("debate_id")
    .notNull()
    .unique()
    .references(() => debate.id, { onDelete: "cascade" }),
  dimensions: jsonb("dimensions").notNull(),
  overallScore: integer("overall_score").notNull(),
  strengths: jsonb("strengths").notNull(),
  weaknesses: jsonb("weaknesses").notNull(),
  missedOpportunities: jsonb("missed_opportunities").notNull(),
  overallFeedback: text("overall_feedback").notNull(),
  debateOutcome: debateOutcome("debate_outcome").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const llmUsage = pgTable(
  "llm_usage",
  {
    id: text("id").primaryKey(),
    debateId: text("debate_id").references(() => debate.id, { onDelete: "set null" }),
    kind: llmUsageKind("kind").notNull(),
    model: text("model").notNull(),
    tokensIn: integer("tokens_in").notNull(),
    tokensOut: integer("tokens_out").notNull(),
    estimatedCost: numeric("estimated_cost", { precision: 12, scale: 6 }).notNull().default("0"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("llm_usage_created_at_idx").on(t.createdAt)],
);
