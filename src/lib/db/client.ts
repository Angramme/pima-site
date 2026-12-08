// Relative imports only: scripts/ load this file directly with Node.
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.ts";

/**
 * A lazy connection pool: nothing connects until the first query, so builds never open one.
 * @param url on Supabase, the transaction pooler (port 6543). It cannot keep prepared statements,
 * and queries pipelined on one connection hang there (seen with max: 1 and four parallel queries),
 * so each connection runs one query at a time and the others wait their turn.
 */
export function connect(url: string, options: postgres.Options<{}> = {}){
    const client = postgres(url, { prepare: false, max_pipeline: 1, max: 5, idle_timeout: 20, ...options });
    return drizzle({ client, schema, casing: "snake_case" });
}

export type DB = ReturnType<typeof connect>;
