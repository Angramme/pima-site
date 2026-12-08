// User documents for Prisma 8, which has no stored defaults on MongoDB.
import db from "#lib/db";

export type User = NonNullable<Awaited<ReturnType<typeof db.orm.User.first>>>;

const LISTS = ["contact", "nationalite", "admis", "travails", "upvotesIds", "upvotedByIds", "downvotesIds", "downvotedByIds"] as const;

export { new_user } from "#lib/user_defaults";

/**
 * Documents written by Prisma 6 may lack their list fields, which Prisma 8 then leaves out
 * of the result; give them the empty list Prisma 6 used to return.
 * @param keys the list fields the query selected (all of them by default)
 */
export function with_lists<T extends object>(row: T, keys: readonly string[] = LISTS): T {
    const out = { ...row } as Record<string, unknown>;
    for(const k of keys) out[k] ??= [];
    return out as T;
}

/**
 * `base`, or `base-0`, `base-1`, … : the first login no account uses yet
 * @param {string} base e.g. "martin-alice"
 */
export async function unique_login(base: string){
    let login = base;
    for(let i = 0; await db.orm.User.where({ login }).select("id").first(); i++)
        login = `${base}-${i}`;
    return login;
}
