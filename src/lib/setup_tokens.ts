import { and, eq, gt, lte } from "drizzle-orm";
import db, { sessions, setup_tokens, users } from "#lib/db";
import { hash_password, hash_token, new_token } from "#lib/passwords";

const SETUP_TOKEN_TTL_MS = 7*24*60*60*1000;
export const RESET_TOKEN_TTL_MS = 60*60*1000;

/**
 * Creates a one-time link token letting the user choose their password, replacing any previous one
 */
export async function create_setup_token(user_id: string, ttl_ms = SETUP_TOKEN_TTL_MS){
    const token = new_token();
    const row = { token_hash: hash_token(token), expiresAt: new Date(Date.now() + ttl_ms) };
    await db.insert(setup_tokens).values({ user_id, ...row })
        .onConflictDoUpdate({ target: setup_tokens.user_id, set: row });
    return token;
}

/**
 * @param origin e.g. https://pima.ozieblowski.dev
 */
export function setup_link(origin: string, token: string){
    return `${origin}/setup?token=${encodeURIComponent(token)}`;
}

/**
 * Returns the login of the account the token is for, or null if it is unknown or expired
 */
export async function setup_token_login(token: string){
    const [row] = await db.select({ login: users.login }).from(setup_tokens)
        .innerJoin(users, eq(users.id, setup_tokens.user_id))
        .where(and(eq(setup_tokens.token_hash, hash_token(token)), gt(setup_tokens.expiresAt, new Date())));
    return row?.login ?? null;
}

/**
 * Sets the password of the token's account and invalidates the token.
 * Returns the account's id and login, or null if the token is unknown, expired or already used.
 * @param new_pwd already validated with check_new_password
 */
export async function consume_setup_token(token: string, new_pwd: string){
    const password = await hash_password(new_pwd);
    return db.transaction(async (tx) => {
        // deleting first makes the token single-use even under concurrent requests
        const [rec] = await tx.delete(setup_tokens)
            .where(and(eq(setup_tokens.token_hash, hash_token(token)), gt(setup_tokens.expiresAt, new Date())))
            .returning({ user_id: setup_tokens.user_id });
        if(!rec) return null;
        const [user] = await tx.update(users).set({ password }).where(eq(users.id, rec.user_id)).returning({ id: users.id, login: users.login });
        await tx.delete(sessions).where(eq(sessions.user_id, rec.user_id));
        return user ?? null;
    });
}

/**
 * Deletes the links that have expired unused; returns how many
 */
export async function delete_expired_setup_tokens(){
    const deleted = await db.delete(setup_tokens).where(lte(setup_tokens.expiresAt, new Date()))
        .returning({ token_hash: setup_tokens.token_hash });
    return deleted.length;
}
