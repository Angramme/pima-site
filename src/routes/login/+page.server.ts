import { fail, redirect } from '@sveltejs/kit';
import { log_in_user, set_session_cookie } from "#lib/sessions"
import { clear_failed_logins, login_blocked, record_failed_login } from "#lib/ratelimit"
import db from '#lib/db';

/**
 * Returns the redirect target if it stays on this site, null otherwise
 * @param {string | null} target value of the ?redirect= parameter
 * @param {URL} url current url
 */
function safe_redirect(target: string | null, url: URL){
    if(!target) return null;
    try{
        const dest = new URL(target, url.origin);
        if(dest.origin == url.origin) return dest.pathname + dest.search + dest.hash;
    }catch{}
    return null;
}

/** @type {import('./$types').PageServerLoad} */
export async function load({ locals, url }) {
    if(locals.user){
        throw redirect(302, safe_redirect(url.searchParams.get("redirect"), url) ?? "/");
    }

    // a real Promise: SvelteKit streams only those, and Prisma 8 results are just thenable
    const admins = Promise.resolve(db.orm.User.where({ admin: true }).select("nom", "prenom", "email").all());

    return {
        streamed: {
            admins
        }
    };
}

/** @type {import('./$types').Actions} */
export const actions = {
    default: async ({ request, cookies, url, getClientAddress }) => {
        const data = await request.formData();
        const login = data.get("login")?.toString();
        const pwd = data.get("password")?.toString();

        if(!login || !pwd) return fail(400, { login, missing: true });

        const ip = getClientAddress();
        if(await login_blocked(login, ip)) return fail(429, { login, too_many: true });
        
        const token = await log_in_user(login, pwd);
        if(!token){
            await record_failed_login(login, ip);
            return fail(400, { login, incorrect: true });
        }
        await clear_failed_logins(login);
        
        set_session_cookie(cookies, token);

        const redir = safe_redirect(url.searchParams.get("redirect"), url);
        if(redir) throw redirect(302, redir);

        
        return { success: true };
    },
};