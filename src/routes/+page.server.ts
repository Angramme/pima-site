import db from '#lib/db';
import { MongoFieldFilter } from '@prisma/orm-mongo/query-ast/execution';
import { end_session } from '#lib/sessions';
import { redirect } from '@sveltejs/kit';


/** @type {import('./$types').PageServerLoad} */
export async function load({ locals, url }) {
    return {
        streamed: {
            // real Promises: SvelteKit streams only those, and Prisma 8 results are just thenable
            members_count: Promise.resolve(db.orm.User.select("id").all()).then(rows => rows.length),
            ancien_count: Promise.resolve(db.orm.User
                .where(MongoFieldFilter.lte("grad_year", new Date().getFullYear()))
                .select("id").all()).then(rows => rows.length),
        }
    }
}

export const actions = {
    accept_cookies: async ({ cookies, request }) => {
        const formData = await request.formData();
        const accept_cookies = formData.get('cookies_accepted')?.toString() ?? 'false';
        cookies.set('cookies_accepted', accept_cookies, { path: '/' });
    },
    disconnect: async ({ cookies }) => {
        await end_session(cookies);
        throw redirect(302, "/");
        return { disconnected: true };
    },
}