import db from "#lib/db";
import { MongoFieldFilter } from "@prisma/orm-mongo/query-ast/execution";

const WINDOW_MS = 15*60*1000;
const MAX_FAILURES_PER_ACCOUNT = 5;
const MAX_FAILURES_PER_IP = 20;

const account_key = (login: string) => `login:${login.toLowerCase()}`;
const ip_key = (ip: string) => `ip:${ip}`;

async function count_recent(key: string){
    const recent = await db.orm.LoginAttempt
        .where({ key })
        .where(MongoFieldFilter.gt("createdAt", new Date(Date.now() - WINDOW_MS)))
        .select("id")
        .all();
    return recent.length;
}

/**
 * true if this account or IP has failed too many logins in the last 15 minutes
 * @param {string} login
 * @param {string} ip
 */
export async function login_blocked(login: string, ip: string){
    const [account, address] = await Promise.all([count_recent(account_key(login)), count_recent(ip_key(ip))]);
    return account >= MAX_FAILURES_PER_ACCOUNT || address >= MAX_FAILURES_PER_IP;
}

/**
 * @param {string} login
 * @param {string} ip
 */
export async function record_failed_login(login: string, ip: string){
    await db.orm.LoginAttempt.createAndCount([{ key: account_key(login) }, { key: ip_key(ip) }]);
    // forget attempts that no longer count
    await db.orm.LoginAttempt.where(MongoFieldFilter.lt("createdAt", new Date(Date.now() - WINDOW_MS))).deleteAndCount();
}

/**
 * @param {string} login
 */
export async function clear_failed_logins(login: string){
    await db.orm.LoginAttempt.where({ key: account_key(login) }).deleteAndCount();
}
