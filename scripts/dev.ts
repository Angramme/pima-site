// Local development only: starts a throwaway in-memory Postgres (PGlite) with the real
// migrations and fake alumni, then runs `astro dev` against it. Nothing here reaches production.
import { spawn } from "node:child_process";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/lib/db/schema.ts";
import { seed_mock_data } from "./mock-data.ts";

const PORT = 54329;

const pglite = await PGlite.create();
const db = drizzle({ client: pglite, schema, casing: "snake_case" });
await migrate(db, { migrationsFolder: "drizzle" });
await seed_mock_data(db);

// more than one connection: a restart of astro dev reconnects before the old connection is gone,
// and psql can look in (psql -h 127.0.0.1 -p 54329 -U postgres). The site itself uses one (src/lib/db.ts).
const server = new PGLiteSocketServer({ db: pglite, port: PORT, host: "127.0.0.1", maxConnections: 10 });
await server.start();

const env = {
    ...process.env,
    DATABASE_URL: `postgres://postgres@127.0.0.1:${PORT}/postgres`,
    PASSWORD_HASH_SALT: process.env.PASSWORD_HASH_SALT ?? "dev",
    SMTP_USER: process.env.SMTP_USER ?? "dev",
    SMTP_PWD: process.env.SMTP_PWD ?? "dev",
};

// --ignore-lock keeps astro in the foreground even when it detects a coding agent
// (it would otherwise detach, and this script, which holds the database, would exit)
const astro = spawn("pnpm", ["exec", "astro", "dev", "--ignore-lock", ...process.argv.slice(2)], { env, stdio: "inherit" });

async function stop(code: number){
    astro.kill();
    await server.stop();
    await pglite.close();
    process.exit(code);
}
astro.on("exit", (code) => stop(code ?? 0));
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
