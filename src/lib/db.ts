import { DATABASE_URL } from "astro:env/server";
import { connect } from "./db/client.ts";

export * from "./db/schema.ts";

// one connection in development: the local PGlite server (scripts/dev.ts) runs one query at a time
const db = connect(DATABASE_URL, import.meta.env.DEV ? { max: 1 } : {});
export default db;
