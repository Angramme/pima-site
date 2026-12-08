import { defineConfig } from "drizzle-kit";

// `pnpm db:generate` writes a migration from src/lib/db/schema.ts;
// `pnpm db:migrate` applies the pending ones to DATABASE_URL
// (on Supabase, the direct or session pooler URL, port 5432: migrations need a session).
export default defineConfig({
    dialect: "postgresql",
    schema: "./src/lib/db/schema.ts",
    out: "./drizzle",
    casing: "snake_case",
    dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
