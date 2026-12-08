import db from '#lib/db';
import { MongoFieldFilter } from '@prisma/orm-mongo/query-ast/execution';
import { new_user, unique_login, with_lists } from '#lib/users';
import { check_new_password, check_password, hash_password } from '#lib/sessions';
import { create_setup_token, delete_user_dependents, setup_link } from '#lib/setup_tokens';
import { capFirst, INTERNAL_ERROR } from '#lib/utils';
import { sendCreationMail } from '#lib/mail';
import { LIMITS, parse_grad_year, parse_profile_form } from '#lib/validation';

/** @type {import('./$types').PageServerLoad} */
export async function load({ locals, depends }) {
    depends("user:update");
    if(!locals.user) return { user: null };

    const row = await db.orm.User.where({ id: locals.user.id }).select(
        "admis", "choisi", "grad_year", "public_description", "email", "contact", "nom", "prenom",
        "nationalite", "description", "travails", "moyenneL2", "moyenneL3",
        "login", "admin", "createdAt", "updatedAt",
    ).first();

    return {
        user: row && with_lists(row, ["admis", "contact", "nationalite", "travails"]),
    }
}

/** @type {import('./$types').Actions} */
export const actions = {
    pwd_chg: async ({ request, locals }) => {
        const data = await request.formData();
        const old_pwd = data.get("old_pwd");
        const new_pwd = data.get("new_pwd");
        if(!locals.user || !old_pwd || !new_pwd) return { pwd_rst_missing: true };
        const weak = check_new_password(new_pwd.toString());
        if(weak) return { pwd_rst_weak: weak };
        const user_id = await check_password(locals.user.login, old_pwd.toString());
        if(!user_id) return { pwd_rst_incorrect: true };
        try{
            await db.orm.User.where({ id: user_id }).update({ password: await hash_password(new_pwd.toString()) });
        }catch(error){
            console.error(error);
            return { pwd_rst_errror: INTERNAL_ERROR };
        }
        return { pwd_rst_success: true };
    },
    update_data: async ({ request, locals }) => {
        const data = await request.formData();

        if(!locals.user) return { update_failure: "user logged out!" };

        const parsed = parse_profile_form(data);
        if(!parsed.ok) return { update_failure: parsed.error };
        try{
            await db.orm.User.where({ id: locals.user.id }).update({ ...parsed.value, sleeping: false });
        }catch(error){
            console.error(error);
            return { update_failure: INTERNAL_ERROR };
        }
        
        return { update_success: true };
    },
    delete_account: async ({ locals })=>{
        if(!locals.user) return { delete_failure: "Vous n'etez pas connectés" };
        try{
            await delete_user_dependents(locals.user.id);
            await db.orm.User.where({ id: locals.user.id }).delete();
        }catch(error){
            console.error(error);
            return { delete_failure: INTERNAL_ERROR };
        }
        return { delete_success: true };
    },
    create_account: async ({ locals, request, url }) => {
        if(!locals.user) return { creation_failure: "user logged out" };
        if(!locals.user.admin) return { creation_failure: "user does not have permissions" };

        const data = await request.formData();
        if(!data.has("prenom") || !data.has("nom") || !data.has("grad_year"))
            return { creation_failure: "form data incomplete" };

        const prenom = data.get("prenom")?.toString().trim() || ""; 
        const nom = data.get("nom")?.toString().trim() || ""; 
        if(!prenom || !nom || prenom.length > LIMITS.name || nom.length > LIMITS.name)
            return { creation_failure: "prénom et nom requis (100 caractères max)" };
        const login = await unique_login(`${nom.toLowerCase()}-${prenom.toLowerCase()}`);
        const grad_year = parse_grad_year(data.get("grad_year")?.toString());
        if(grad_year === null) return { creation_failure: "année de diplôme invalide" };

        let token;
        try{
            // no usable password until the user opens the setup link
            const user = await db.orm.User.create(new_user({ prenom, nom, login, grad_year }));
            token = await create_setup_token(user.id);
        }catch(error){
            console.error(error);
            return { creation_failure: INTERNAL_ERROR }
        }

        return { creation_success: true, new_account_login: login, setup_link: setup_link(url.origin, token) }; 
    },
    mass_create_accounts: async ({ locals, request, url }) => {
        if(!locals.user) return { creation_failure: "user logged out" };
        if(!locals.user.admin) return { creation_failure: "user does not have permissions" };

        const data = await request.formData();
        if(!data.has("emails") || !data.has("grad_year"))
            return { creation_failure: "form data incomplete" };

        const emails_s = data.getAll("emails")
            ?.map(s=>s?.toString())
            .flatMap(s=>s.split(";"))
            .map(s=>s.trim())
            .filter(s=>s.length > 0);

        if(emails_s.length == 0)
            return { creation_failure: "no emails provided, invalid request!" };
        if(emails_s.length > 200)
            return { creation_failure: "200 comptes maximum par envoi" };
        
        const email_correct = 
            /**
             * @param {string} s 
             * @returns bool
             */
            (s: string)=>(s.split('@')[1] == "etu.sorbonne-universite.fr");
        if(!emails_s.every(email_correct)){
            return { creation_failure: "invalid email address host found (does not match etu.sorbonne-universite.fr) mismatches: [" + emails_s.filter(s=>!email_correct(s)).join("; ") + "]"};
        }


        const prenom_nom = emails_s
            .map(s=>s.split("@")[0].split("."))
            .map(([pre, nom])=>[capFirst(pre.replaceAll("_", " ").trim()), capFirst(nom.replaceAll("_", " ").trim())]);

        const bases = prenom_nom.map(([prenom, nom])=>(nom+" "+prenom).replaceAll(" ", "-").toLowerCase());

        const grad_year = parse_grad_year(data.get("grad_year")?.toString());
        if(grad_year === null) return { creation_failure: "année de diplôme invalide" };

        const created: { id: string, prenom: string, nom: string, login: string, email: string, token: string }[] = [];
        try{
            for(const [i, base] of bases.entries()){
                const [prenom, nom] = prenom_nom[i];
                const email = emails_s[i];
                // created one by one so two people with the same name get different logins
                const login = await unique_login(base);
                // no usable password until the user opens the setup link
                const user = await db.orm.User.create(new_user({ prenom, nom, login, grad_year, email }));
                created.push({ id: user.id, prenom, nom, login, email, token: await create_setup_token(user.id) });
            }
        }catch(error){
            console.error(error);
            await delete_created(created.map(({ id })=>id));
            return { creation_failure: INTERNAL_ERROR }
        }

        try{
            await Promise.all(
                created.map(({ prenom, nom, login, email, token })=>
                    sendCreationMail(email, login, nom, prenom, setup_link(url.origin, token))));
        }catch(error){
            // cleanup, since error occured, return to the previous state
            await delete_created(created.map(({ id })=>id));
            console.error(error);
            return { creation_failure: "L'envoi des emails a échoué, aucun compte n'a été créé." };
        }


        return { creation_success: true, new_account_login: created.map(({ login })=>login).join(";") }; 
    },
};

/**
 * Deletes the accounts created by a failed mass creation
 * @param {string[]} ids
 */
async function delete_created(ids: string[]){
    for(const id of ids) await delete_user_dependents(id);
    if(ids.length) await db.orm.User.where(MongoFieldFilter.in("id", ids)).deleteAndCount();
}
