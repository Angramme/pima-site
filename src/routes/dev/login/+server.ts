import { dev } from '$app/env';
import { error, redirect } from '@sveltejs/kit';
import prisma from '#lib/prisma';
import { hash_token, new_token, set_session_cookie } from '#lib/sessions';

// Local development only: /dev/login?as=admin logs in as a mock user without a password.
// `dev` is false in production builds, so this route always 404s there.
export async function GET({ url, cookies }) {
    if(!dev) throw error(404, "Not found");

    const login = url.searchParams.get("as") ?? "admin";
    const user = await prisma.user.findFirst({ where: { login }, select: { id: true } });
    if(!user) throw error(404, `no mock user "${login}"`);

    await prisma.session.deleteMany({ where: { user_id: user.id } });
    const token = new_token();
    await prisma.session.create({ data: { user_id: user.id, token_hash: hash_token(token) } });
    set_session_cookie(cookies, token);

    const to = url.searchParams.get("redirect") ?? "/";
    throw redirect(302, to.startsWith("/") && !to.startsWith("//") ? to : "/");
}
