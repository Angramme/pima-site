import { and, eq, ne, or } from "drizzle-orm";
import db, { users } from "#lib/db";
import { normalize_email } from "#lib/validation";

/**
 * `base`, or `base-0`, `base-1`, … : the first login no account uses yet
 * @param base e.g. "martin-alice"
 */
export async function unique_login(base: string){
    let login = base;
    for(let i = 0; (await db.select({ id: users.id }).from(users).where(eq(users.login, login))).length; i++)
        login = `${base}-${i}`;
    return login;
}

/** what the login form accepts: a login, or either of the account's emails */
export function identifier_matches(identifier: string){
    if(!identifier.includes("@")) return eq(users.login, identifier.trim());
    const email = normalize_email(identifier);
    return or(eq(users.sorbonne_email, email), eq(users.recovery_email, email))!;
}

/**
 * true if an account other than `except_id` already has this address, as either of its emails
 * @param email normalised
 */
export async function email_taken(email: string, except_id?: string){
    const [row] = await db.select({ id: users.id }).from(users).where(and(
        or(eq(users.sorbonne_email, email), eq(users.recovery_email, email)),
        except_id ? ne(users.id, except_id) : undefined,
    )).limit(1);
    return !!row;
}

/** the first of these addresses another account uses, or null */
export async function first_taken_email(emails: (string | null)[], except_id?: string){
    for(const email of emails) if(email && await email_taken(email, except_id)) return email;
    return null;
}
