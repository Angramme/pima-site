import { fail } from '@sveltejs/kit';
import { check_new_password } from '#lib/sessions';
import { consume_setup_token, setup_token_login } from '#lib/setup_tokens';

/** @type {import('./$types').PageServerLoad} */
export async function load({ url }) {
    const token = url.searchParams.get("token") ?? "";
    const login = token ? await setup_token_login(token) : null;
    return { token, login };
}

/** @type {import('./$types').Actions} */
export const actions = {
    default: async ({ request }) => {
        const data = await request.formData();
        const token = data.get("token")?.toString() ?? "";
        const new_pwd = data.get("new_pwd")?.toString() ?? "";
        const rep_pwd = data.get("rep_pwd")?.toString() ?? "";

        if(new_pwd != rep_pwd) return fail(400, { mismatch: true });
        const weak = check_new_password(new_pwd);
        if(weak) return fail(400, { weak });

        const login = await consume_setup_token(token, new_pwd);
        if(!login) return fail(400, { invalid: true });

        return { success: true, login };
    },
};
