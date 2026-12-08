import { dev } from '$app/env';
import { error, redirect } from '@sveltejs/kit';
import db from '#lib/db';
import { hash_token, new_token, set_session_cookie } from '#lib/sessions';

// Local development only: /dev/login?as=admin logs in as a mock user without a password.
// `dev` is false in production builds, so this route always 404s there.
export async function GET({ url, cookies }) {
    if(!dev) throw error(404, "Not found");

    const login = url.searchParams.get("as") ?? "admin";
    const user = await db.orm.User.where({ login }).select("id").first();
    if(!user) throw error(404, `no mock user "${login}"`);

    await db.orm.Session.where({ user_id: user.id }).deleteAndCount();
    const token = new_token();
    await db.orm.Session.create({ user_id: user.id, token_hash: hash_token(token) });
    set_session_cookie(cookies, token);

    const to = url.searchParams.get("redirect") ?? "/";
    throw redirect(302, to.startsWith("/") && !to.startsWith("//") ? to : "/");
}
