import type { AstroCookies } from "astro";
import { PASSWORD_HASH_SALT } from "astro:env/server";
import { eq, lt } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import db, { sessions, users } from "#lib/db";
import { hash_password, hash_token, new_token, verify_password } from "#lib/passwords";

// Not "sessionID", the name the pre-2026 site used for its ObjectId sessions
const SESSION_ID_COOKIE = "session";
const SESSION_MAX_AGE = 3*60*60; // seconds

let dummy_hash: Promise<string> | undefined;

/**
 * Verifies password and returns users id if correct, null otherwise
 */
export async function check_password(login: string, pwd: string){
    const [user] = await db.select({ id: users.id, password: users.password }).from(users).where(eq(users.login, login));
    if(!user){
        // spend the same time as for a real account so logins cannot be probed by timing
        dummy_hash ??= hash_password(randomBytes(16).toString("hex"));
        await verify_password(login, pwd, await dummy_hash, PASSWORD_HASH_SALT);
        return null;
    }
    const { ok, rehash } = await verify_password(login, pwd, user.password, PASSWORD_HASH_SALT);
    if(!ok) return null;
    // The old site keeps its own copy of the data in MongoDB, so upgrading here cannot lock anyone out of it
    if(rehash) await db.update(users).set({ password: await hash_password(pwd) }).where(eq(users.id, user.id));
    return user.id;
}

/**
 * Starts a new session for the user, ending any previous one, and returns its token
 */
export async function start_session(user_id: string){
    const token = new_token();
    await db.insert(sessions).values({ user_id, token_hash: hash_token(token) })
        .onConflictDoUpdate({ target: sessions.user_id, set: { token_hash: hash_token(token), createdAt: new Date() } });
    return token;
}

/**
 * Logs the user in and returns a session token, or null if the password is wrong
 */
export async function log_in_user(login: string, pwd: string){
    const user_id = await check_password(login, pwd);
    return user_id ? start_session(user_id) : null;
}

/**
 * @param token session token returned by log_in_user
 */
export function set_session_cookie(cookies: AstroCookies, token: string){
    cookies.set(SESSION_ID_COOKIE, token, {
        path: '/',
        httpOnly: true,
        secure: import.meta.env.PROD,
        sameSite: 'lax',
        maxAge: SESSION_MAX_AGE,
    });
}

/**
 * Get the user associated to the session cookie
 */
export async function session_get_user(cookies: AstroCookies): Promise<App.Locals["user"]> {
    const token = cookies.get(SESSION_ID_COOKIE)?.value;
    if(!token) return null;
    const [rec] = await db
        .select({
            // keep in sync with App.Locals in src/env.d.ts
            createdAt: sessions.createdAt,
            user: { id: users.id, prenom: users.prenom, nom: users.nom, admin: users.admin, login: users.login, sleeping: users.sleeping },
        })
        .from(sessions)
        .innerJoin(users, eq(users.id, sessions.user_id))
        .where(eq(sessions.token_hash, hash_token(token)));
    if(!rec){
        cookies.delete(SESSION_ID_COOKIE, { path: '/' });
        return null;
    }
    if(Date.now() - rec.createdAt.getTime() > SESSION_MAX_AGE*1000){
        await db.delete(sessions).where(eq(sessions.token_hash, hash_token(token)));
        cookies.delete(SESSION_ID_COOKIE, { path: '/' });
        return null;
    }
    return rec.user;
}

export async function end_session(cookies: AstroCookies){
    const token = cookies.get(SESSION_ID_COOKIE)?.value;
    if(!token) return false;
    await db.delete(sessions).where(eq(sessions.token_hash, hash_token(token)));
    cookies.delete(SESSION_ID_COOKIE, { path: '/' });
    return true;
}

/**
 * Deletes the sessions older than their cookie (left behind by users who never came back); returns how many
 */
export async function delete_expired_sessions(){
    const deleted = await db.delete(sessions)
        .where(lt(sessions.createdAt, new Date(Date.now() - SESSION_MAX_AGE*1000)))
        .returning({ token_hash: sessions.token_hash });
    return deleted.length;
}
