import type { APIRoute } from "astro";
import { eq } from "drizzle-orm";
import db, { users } from "#lib/db";
import { set_session_cookie, start_session } from "#lib/sessions";

// Local development only: /dev/login?as=admin logs in as a mock user without a password.
// import.meta.env.DEV is false in production builds, so this route always 404s there.
export const GET: APIRoute = async ({ url, cookies, redirect }) => {
    if(!import.meta.env.DEV) return new Response("Not found", { status: 404 });

    const login = url.searchParams.get("as") ?? "admin";
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.login, login));
    if(!user) return new Response(`no mock user "${login}"`, { status: 404 });

    set_session_cookie(cookies, await start_session(user.id));

    const to = url.searchParams.get("redirect") ?? "/";
    return redirect(to.startsWith("/") && !to.startsWith("//") ? to : "/", 302);
};
