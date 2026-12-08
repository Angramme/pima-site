import { eq } from "drizzle-orm";
import db, { users } from "#lib/db";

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
