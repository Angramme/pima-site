import prisma from "#lib/prisma";
import { hash_password, hash_token, new_token } from "#lib/sessions";

const SETUP_TOKEN_TTL_MS = 7*24*60*60*1000;

/**
 * Creates a one-time link token letting the user choose their password, replacing any previous one
 * @param {string} user_id
 */
export async function create_setup_token(user_id: string){
    const token = new_token();
    await prisma.setupToken.deleteMany({ where: { user_id } });
    await prisma.setupToken.create({
        data: { user_id, token_hash: hash_token(token), expiresAt: new Date(Date.now() + SETUP_TOKEN_TTL_MS) },
    });
    return token;
}

/**
 * @param {string} origin e.g. https://pima.ozieblowski.dev
 * @param {string} token
 */
export function setup_link(origin: string, token: string){
    return `${origin}/setup?token=${encodeURIComponent(token)}`;
}

/**
 * Returns the login of the account the token is for, or null if it is unknown or expired
 * @param {string} token
 */
export async function setup_token_login(token: string){
    const rec = await prisma.setupToken.findFirst({ where: { token_hash: hash_token(token) } });
    if(!rec || rec.expiresAt < new Date()) return null;
    const user = await prisma.user.findFirst({ where: { id: rec.user_id }, select: { login: true } });
    return user?.login ?? null;
}

/**
 * Sets the password of the token's account and invalidates the token.
 * Returns the login, or null if the token is unknown, expired or already used.
 * @param {string} token
 * @param {string} new_pwd already validated with check_new_password
 */
export async function consume_setup_token(token: string, new_pwd: string){
    const rec = await prisma.setupToken.findFirst({ where: { token_hash: hash_token(token) } });
    if(!rec || rec.expiresAt < new Date()) return null;
    // deleting first makes the token single-use even under concurrent requests
    const { count } = await prisma.setupToken.deleteMany({ where: { id: rec.id } });
    if(count == 0) return null;

    const user = await prisma.user.update({
        where: { id: rec.user_id },
        data: { password: await hash_password(new_pwd) },
        select: { login: true },
    });
    await prisma.session.deleteMany({ where: { user_id: rec.user_id } });
    return user.login;
}

/**
 * Removes everything that references a user, so the user itself can be deleted
 * @param {string} user_id
 */
export async function delete_user_dependents(user_id: string){
    await prisma.session.deleteMany({ where: { user_id } });
    await prisma.setupToken.deleteMany({ where: { user_id } });
}
