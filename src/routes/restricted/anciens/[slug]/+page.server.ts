import { error } from '@sveltejs/kit';
import db from '#lib/db';
import { with_lists } from '#lib/users';
import { delete_user_dependents } from '#lib/setup_tokens';
import { INTERNAL_ERROR } from '#lib/utils';
import { is_object_id } from '#lib/validation';

/** @type {import('./$types').PageServerLoad} */
export async function load({ params, locals, depends }) {
    depends("user:update");

    // not an ObjectId: Prisma would throw, and it cannot match anyone anyway
    if(!is_object_id(params.slug)) throw error(404, "Cette personne n'est pas répertoriée");

    const row = await db.orm.User.where({ id: params.slug }).select(
        // never the password
        "prenom", "nom", "email", "contact", "grad_year", "nationalite", "moyenneL2", "moyenneL3",
        "admis", "choisi", "travails", "description", "createdAt",
        // only shown to admins, removed below otherwise
        "admin", "updatedAt", "login", "id",
    ).first();
    if(!row) throw error(404, "Cette personne n'est pas répertoriée");

    const { admin, updatedAt, login, id, ...user } = with_lists(row, ["contact", "nationalite", "admis", "travails"]);
    const for_admins: Partial<{ admin: boolean, updatedAt: Date, login: string, id: string }> =
        locals.user?.admin ? { admin, updatedAt, login, id } : {};
    return {
        subject: { ...user, ...for_admins },
    };
};

/** @type {import('./$types').Actions} */
export const actions = {
    user_status_change: async ({ request, locals }) => {
        if(!locals.user) return { error: "user logged out" };
        if(!locals.user.admin) return { error: "user does not have privilages" };
        const data = await request.formData();

        const user_id = data.get("user_id")?.toString();
        if(is_object_id(user_id) && (data.has("admin_rights_on") || data.has("admin_rights_off"))){
            try{
                await db.orm.User.where({ id: user_id }).update({ admin: data.has("admin_rights_on") });
            }catch(error){
                console.error(error);
                return { error: INTERNAL_ERROR }
            }

            return { success: true };
        }else{
            return { error: "invalid form data" };
        }
    },
    user_delete: async ({ request, locals}) => {
        if(!locals.user) return { error: "user logged out" };
        if(!locals.user.admin) return { error: "user does not have privilages" };
        const data = await request.formData();

        const user_id = data.get("user_id")?.toString();
        if(!is_object_id(user_id)) return { error: "invalid form data" };

        try{
            await delete_user_dependents(user_id);
            await db.orm.User.where({ id: user_id }).delete();
        }catch(error){
            console.error(error);
            return { error: INTERNAL_ERROR }
        }

        return { success: true };
    }
};