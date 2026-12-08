import type { Cookies } from "@sveltejs/kit";
import prisma from "#lib/prisma";
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { PASSWORD_HASH_SALT } from '$app/env/private'

const SESSION_ID_COOKIE = "sessionID";
const SESSION_MAX_AGE = 3*60*60; // seconds

export const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 1024;

// scrypt parameters, stored alongside each hash so they can be raised later
const SCRYPT_N = 2**15;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 32;
const SCRYPT_MAXMEM = 64*1024*1024;

function scrypt_async(pwd: string, salt: Buffer, N: number, r: number, p: number): Promise<Buffer> {
    return new Promise((resolve, reject) =>
        scrypt(pwd, salt, SCRYPT_KEYLEN, { N, r, p, maxmem: SCRYPT_MAXMEM },
            (err, key) => err ? reject(err) : resolve(key)));
}

/**
 * Returns an error message if the password is not acceptable as a new password, null otherwise
 * @param {string} pwd
 */
export function check_new_password(pwd: string): string | null {
    if(pwd.length < MIN_PASSWORD_LENGTH) return `Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`;
    if(pwd.length > MAX_PASSWORD_LENGTH) return "Le mot de passe est trop long.";
    return null;
}

/**
 * hashes password with scrypt and a random per-user salt
 * @param {string} pwd password
 * @returns {Promise<string>} "scrypt$N$r$p$salt$hash"
 */
export async function hash_password(pwd: string){
    const salt = randomBytes(16);
    const key = await scrypt_async(pwd, salt, SCRYPT_N, SCRYPT_R, SCRYPT_P);
    return ["scrypt", SCRYPT_N, SCRYPT_R, SCRYPT_P, salt.toString("base64"), key.toString("base64")].join("$");
}

/**
 * The pre-2026 hash: a single SHA3-256 round. Only used to verify, and then upgrade, old passwords.
 */
function legacy_hash_password(usr: string, pwd: string){
    const hash = createHash('sha3-256');
    hash.update(usr+pwd+PASSWORD_HASH_SALT);
    return hash.digest();
}

/**
 * Verifies a password against a stored hash
 * @returns ok: password matches, rehash: the stored hash is outdated and should be replaced
 */
async function verify_password(login: string, pwd: string, stored: string){
    if(stored.startsWith("scrypt$")){
        const [, N, r, p, salt, key] = stored.split("$");
        const expected = Buffer.from(key, "base64");
        const actual = await scrypt_async(pwd, Buffer.from(salt, "base64"), Number(N), Number(r), Number(p));
        const ok = actual.length == expected.length && timingSafeEqual(actual, expected);
        return { ok, rehash: ok && Number(N) < SCRYPT_N };
    }
    if(/^[0-9a-f]{64}$/.test(stored)){
        const ok = timingSafeEqual(legacy_hash_password(login, pwd), Buffer.from(stored, "hex"));
        return { ok, rehash: ok };
    }
    // e.g. "" for accounts that have not chosen a password yet
    return { ok: false, rehash: false };
}

let dummy_hash: Promise<string> | undefined;

/**
 * Verifies password and returns users id if correct, null otherwise
 * @param {string} login login
 * @param {string} pwd  password
 */
export async function check_password(login: string, pwd: string){
    const user = await prisma.user.findFirst({
        where: {
            login: login,
        },
        select: {
            id: true,
            password: true,
        }
    });
    if(!user){
        // spend the same time as for a real account so logins cannot be probed by timing
        dummy_hash ??= hash_password(randomBytes(16).toString("hex"));
        await verify_password(login, pwd, await dummy_hash);
        return null;
    }
    const { ok, rehash } = await verify_password(login, pwd, user.password);
    if(!ok) return null;
    // Vercel preview deployments share the production database: upgrading a hash there
    // would lock that user out of the production site while it still runs older code.
    if(rehash && process.env.VERCEL_ENV != "preview"){
        await prisma.user.update({
            where: { id: user.id },
            data: { password: await hash_password(pwd) },
        });
    }

    return user.id;
}

/**
 * sha256 of a random token, what we store in the database instead of the token itself
 * @param {string} token
 */
export function hash_token(token: string){
    return createHash("sha256").update(token).digest("hex");
}

/**
 * @returns a new unguessable token, safe to put in cookies and URLs
 */
export function new_token(){
    return randomBytes(32).toString("base64url");
}

/**
 * Logs the user in and returns a session token
 * @param {string} user_login login
 * @param {string} user_pwd  paszsword
 */
export async function log_in_user(user_login: string, user_pwd: string){
    // verify password and retreive user id
    const user_id = await check_password(user_login, user_pwd);
    if(!user_id) return null;

    // delete all older sessions
    await prisma.session.deleteMany({
        where: { user_id },
    });

    // create new session
    const token = new_token();
    await prisma.session.create({
        data: { user_id, token_hash: hash_token(token) }
    });
    return token;
}

/**
 * @param {Cookies} cookies
 * @param {string} token session token returned by log_in_user
 */
export function set_session_cookie(cookies: Cookies, token: string){
    cookies.set(SESSION_ID_COOKIE, token, {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        maxAge: SESSION_MAX_AGE,
    });
}

/**
 * Get the user associated to the session cookie
 * @param {Cookies} cookies
 */
export async function session_get_user(cookies: Cookies){
    const token = cookies.get(SESSION_ID_COOKIE);
    if(!token) return null;
    const rec = await prisma.session.findFirst({
        where: { token_hash: hash_token(token) },
        select: {
            id: true,
            user: { select: { // verify if is consistent with app.d.ts,},
                id: true,
                prenom: true,
                nom: true,
                admin: true,
                login: true,
                sleeping: true,
            } },
            createdAt: true,
        }
    });
    if(!rec){
        cookies.delete(SESSION_ID_COOKIE, { path: '/' });
        return null;
    }
    // check if lived for more than 3 hours
    const now = new Date().getTime();
    const diff = now - rec.createdAt.getTime();
    if(diff > SESSION_MAX_AGE*1000){
        await prisma.session.deleteMany({
            where: { id: rec.id },
        });
        cookies.delete(SESSION_ID_COOKIE, { path: '/' });
        return null;
    };
    return rec.user;
}

/**
 *
 * @param {Cookies} cookies
 */
export async function end_session(cookies: Cookies){
    const token = cookies.get(SESSION_ID_COOKIE);
    if(!token) return false;
    await prisma.session.deleteMany({
        where: { token_hash: hash_token(token) }
    });
    cookies.delete(SESSION_ID_COOKIE, { path: '/' });
    return true;
}
