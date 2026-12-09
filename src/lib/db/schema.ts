// The database, on Supabase Postgres. The single source of truth for the tables:
// `pnpm db:generate` writes the SQL migrations in drizzle/ from this file.
// Column names are the snake_case of the keys (casing: "snake_case" in client.ts and drizzle.config.ts).
// Relative imports only: scripts/ load this file directly with Node.
import { sql } from "drizzle-orm";
import { bigserial, boolean, check, doublePrecision, index, integer, pgTable, primaryKey, smallint, text, timestamp } from "drizzle-orm/pg-core";
import { new_id } from "../ids.ts";

const timestamptz = () => timestamp({ withTimezone: true });
const text_list = () => text().array().notNull().default(sql`'{}'::text[]`);

// Every table has row level security on and no policies: Supabase's Data API (the anon and
// authenticated roles) sees nothing. The site connects as the database owner, which RLS skips.

export const users = pgTable("users", {
    // 24 hex characters, like the MongoDB ObjectIds the existing accounts keep (profile URLs use them)
    id: text().primaryKey().$defaultFn(new_id),
    login: text().notNull().unique(),
    // "scrypt$N$r$p$salt$hash", a pre-2026 SHA3 hex digest, or "" until the user picks one
    password: text().notNull().default(""),
    admin: boolean().notNull().default(false),
    // hidden until the user fills in their profile
    sleeping: boolean().notNull().default(true),
    // the description is shown to visitors who are not logged in
    public_description: boolean().notNull().default(false),

    prenom: text().notNull(),
    nom: text(),
    // Both work as a login and receive password reset links; stored in lower case.
    // Unique across both columns: the actions check that no one else has the address in either.
    sorbonne_email: text().unique(), // @etu.sorbonne-universite.fr or @sorbonne-universite.fr
    recovery_email: text().unique(), // a personal address, still read after graduation
    contact: text_list(),          // other ways to reach them
    grad_year: integer().notNull(), // year of the L3
    nationalite: text_list(),
    moyenneL2: doublePrecision("moyenne_l2"),
    moyenneL3: doublePrecision("moyenne_l3"),
    admis: text_list(),            // schools that admitted them
    choisi: text().notNull().default(""), // the school they chose
    travails: text_list(),         // companies and labs
    description: text().notNull().default(""), // Markdown: their path and advice

    createdAt: timestamptz().notNull().defaultNow(),
    updatedAt: timestamptz().notNull().defaultNow().$onUpdate(() => new Date()),
}).enableRLS();

// How useful `voter` found `target`'s advice on /conseils
export const votes = pgTable("votes", {
    voter_id: text().notNull().references(() => users.id, { onDelete: "cascade" }),
    target_id: text().notNull().references(() => users.id, { onDelete: "cascade" }),
    value: smallint().notNull(), // 1 or -1
}, (t) => [
    primaryKey({ columns: [t.voter_id, t.target_id] }),
    index().on(t.target_id),
    check("votes_value", sql`${t.value} in (1, -1)`),
]).enableRLS();

// One session per user: logging in ends the previous one
export const sessions = pgTable("sessions", {
    token_hash: text().primaryKey(), // sha256 of the random token in the cookie
    user_id: text().notNull().unique().references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamptz().notNull().defaultNow(),
}).enableRLS();

// One-time link that lets a new user choose their own password
export const setup_tokens = pgTable("setup_tokens", {
    token_hash: text().primaryKey(), // sha256 of the token in the link
    user_id: text().notNull().unique().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamptz().notNull(),
}).enableRLS();

// Failed logins, counted per account and per IP to throttle guessing
export const login_attempts = pgTable("login_attempts", {
    id: bigserial({ mode: "number" }).primaryKey(),
    key: text().notNull(), // "login:<login>" or "ip:<address>"
    createdAt: timestamptz().notNull().defaultNow(),
}, (t) => [
    index().on(t.key, t.createdAt),
]).enableRLS();

export type User = typeof users.$inferSelect;
