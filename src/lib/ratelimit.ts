import { and, count, eq, gt, lt } from "drizzle-orm";
import db, { login_attempts } from "#lib/db";

const WINDOW_MS = 15*60*1000;
const MAX_FAILURES_PER_ACCOUNT = 5;
const MAX_FAILURES_PER_IP = 20;

const account_key = (login: string) => `login:${login.toLowerCase()}`;
const ip_key = (ip: string) => `ip:${ip}`;
const window_start = () => new Date(Date.now() - WINDOW_MS);

async function count_recent(key: string){
    const [{ n }] = await db.select({ n: count() }).from(login_attempts)
        .where(and(eq(login_attempts.key, key), gt(login_attempts.createdAt, window_start())));
    return n;
}

/**
 * true if this account or IP has failed too many logins in the last 15 minutes
 */
export async function login_blocked(login: string, ip: string){
    const [account, address] = await Promise.all([count_recent(account_key(login)), count_recent(ip_key(ip))]);
    return account >= MAX_FAILURES_PER_ACCOUNT || address >= MAX_FAILURES_PER_IP;
}

export async function record_failed_login(login: string, ip: string){
    await db.insert(login_attempts).values([{ key: account_key(login) }, { key: ip_key(ip) }]);
    await forget_old_attempts();
}

/**
 * Forgets the failed logins that no longer count; returns how many
 */
export async function forget_old_attempts(){
    const deleted = await db.delete(login_attempts).where(lt(login_attempts.createdAt, window_start())).returning({ id: login_attempts.id });
    return deleted.length;
}

const MAX_RESETS_PER_ACCOUNT = 3;
const MAX_RESETS_PER_IP = 10;
const reset_key = (identifier: string) => `reset:${identifier.trim().toLowerCase()}`;
const reset_ip_key = (ip: string) => `reset-ip:${ip}`;

/**
 * true if too many password reset emails were asked for this identifier or IP in the last 15 minutes;
 * otherwise counts this request
 */
export async function reset_blocked(identifier: string, ip: string){
    const [account, address] = await Promise.all([count_recent(reset_key(identifier)), count_recent(reset_ip_key(ip))]);
    if(account >= MAX_RESETS_PER_ACCOUNT || address >= MAX_RESETS_PER_IP) return true;
    await db.insert(login_attempts).values([{ key: reset_key(identifier) }, { key: reset_ip_key(ip) }]);
    return false;
}

export async function clear_failed_logins(login: string){
    await db.delete(login_attempts).where(eq(login_attempts.key, account_key(login)));
}
