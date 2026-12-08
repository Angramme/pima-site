// Everything that changes data. Pages post plain HTML forms to these (progressive enhancement:
// they work without JavaScript), and islands call them directly, e.g. actions.vote(...).
// Failures are ActionErrors whose message is shown to the user as is.
import { ActionError, defineAction, type ActionAPIContext } from "astro:actions";
import { z } from "astro/zod";
import { and, eq, inArray } from "drizzle-orm";
import db, { users, votes } from "#lib/db";
import { is_id } from "#lib/ids";
import { check_new_password, hash_password } from "#lib/passwords";
import { clear_failed_logins, login_blocked, record_failed_login } from "#lib/ratelimit";
import { check_password, end_session, log_in_user, set_session_cookie } from "#lib/sessions";
import { consume_setup_token, create_setup_token, setup_link } from "#lib/setup_tokens";
import { unique_login } from "#lib/users";
import { capFirst, INTERNAL_ERROR } from "#lib/utils";
import { sendCreationMail } from "#lib/mail";
import { LIMITS, parse_grad_year, parse_profile_form } from "#lib/validation";

const fail = (message: string, code: ActionError["code"] = "BAD_REQUEST") => new ActionError({ code, message });

function member({ locals }: ActionAPIContext){
    if(!locals.user) throw fail("Vous n'êtes pas connecté.", "UNAUTHORIZED");
    return locals.user;
}

function admin(context: ActionAPIContext){
    const user = member(context);
    if(!user.admin) throw fail("Réservé aux administrateurs.", "FORBIDDEN");
    return user;
}

/** runs a database write; its errors are logged, and the user only sees INTERNAL_ERROR */
async function write<T>(f: () => Promise<T>): Promise<T> {
    try{
        return await f();
    }catch(error){
        console.error(error);
        throw fail(INTERNAL_ERROR, "INTERNAL_SERVER_ERROR");
    }
}

const text = (data: FormData, k: string) => data.get(k)?.toString() ?? "";

export const server = {
    acceptCookies: defineAction({
        accept: "form",
        handler: async (_, { cookies }) => {
            cookies.set("cookies_accepted", "true", { path: "/", maxAge: 365*24*60*60, sameSite: "lax" });
        },
    }),

    logout: defineAction({
        accept: "form",
        handler: async (_, { cookies }) => {
            await end_session(cookies);
        },
    }),

    login: defineAction({
        accept: "form",
        handler: async (data, { cookies, clientAddress }) => {
            const login = text(data, "login");
            const pwd = text(data, "password");
            if(!login || !pwd) throw fail("Le login et le mot de passe sont obligatoires.");

            if(await login_blocked(login, clientAddress))
                throw fail("Trop de tentatives. Réessayez dans 15 minutes.", "TOO_MANY_REQUESTS");

            const token = await log_in_user(login, pwd);
            if(!token){
                await record_failed_login(login, clientAddress);
                throw fail("Login ou mot de passe incorrect.");
            }
            await clear_failed_logins(login);
            set_session_cookie(cookies, token);
        },
    }),

    setupPassword: defineAction({
        accept: "form",
        handler: async (data) => {
            const new_pwd = text(data, "new_pwd");
            if(new_pwd != text(data, "rep_pwd")) throw fail("Les deux mots de passe ne correspondent pas.");
            const weak = check_new_password(new_pwd);
            if(weak) throw fail(weak);

            const login = await consume_setup_token(text(data, "token"), new_pwd);
            if(!login) throw fail("Ce lien n'est plus valable : il a expiré ou a déjà été utilisé.", "NOT_FOUND");
            return { login };
        },
    }),

    vote: defineAction({
        input: z.object({ id: z.string().refine(is_id), vote: z.enum(["up", "down"]).nullable() }),
        handler: async ({ id, vote }, context) => {
            const voter = member(context).id;
            await write(async () => {
                if(vote) await db.insert(votes).values({ voter_id: voter, target_id: id, value: vote == "up" ? 1 : -1 })
                    .onConflictDoUpdate({ target: [votes.voter_id, votes.target_id], set: { value: vote == "up" ? 1 : -1 } });
                else await db.delete(votes).where(and(eq(votes.voter_id, voter), eq(votes.target_id, id)));
            });
        },
    }),

    updateProfile: defineAction({
        accept: "form",
        handler: async (data, context) => {
            const user = member(context);
            const parsed = parse_profile_form(data);
            if(!parsed.ok) throw fail(parsed.error);
            await write(() => db.update(users).set({ ...parsed.value, sleeping: false }).where(eq(users.id, user.id)));
        },
    }),

    changePassword: defineAction({
        accept: "form",
        handler: async (data, context) => {
            const user = member(context);
            const old_pwd = text(data, "old_pwd");
            const new_pwd = text(data, "new_pwd");
            if(!old_pwd || !new_pwd) throw fail("Manque de mot de passe !");
            if(new_pwd != text(data, "rep_pwd")) throw fail("Les deux mots de passe ne correspondent pas.");
            const weak = check_new_password(new_pwd);
            if(weak) throw fail(weak);
            if(!await check_password(user.login, old_pwd)) throw fail("Mot de passe incorrect !");
            const password = await hash_password(new_pwd);
            await write(() => db.update(users).set({ password }).where(eq(users.id, user.id)));
        },
    }),

    deleteAccount: defineAction({
        accept: "form",
        handler: async (_, context) => {
            const user = member(context);
            // sessions, setup links and votes go with it (on delete cascade)
            await write(() => db.delete(users).where(eq(users.id, user.id)));
            await end_session(context.cookies);
        },
    }),

    createAccount: defineAction({
        accept: "form",
        handler: async (data, context) => {
            admin(context);
            const prenom = text(data, "prenom").trim();
            const nom = text(data, "nom").trim();
            if(!prenom || !nom || prenom.length > LIMITS.name || nom.length > LIMITS.name)
                throw fail(`Prénom et nom requis (${LIMITS.name} caractères max).`);
            const grad_year = parse_grad_year(text(data, "grad_year"));
            if(grad_year === null) throw fail("Année de diplôme invalide.");

            return write(async () => {
                const login = await unique_login(`${nom.toLowerCase()}-${prenom.toLowerCase()}`);
                // no usable password until the user opens the setup link
                const [user] = await db.insert(users).values({ prenom, nom, login, grad_year }).returning({ id: users.id });
                const token = await create_setup_token(user.id);
                return { login, setup_link: setup_link(context.url.origin, token) };
            });
        },
    }),

    massCreateAccounts: defineAction({
        accept: "form",
        handler: async (data, context) => {
            admin(context);
            const emails = data.getAll("emails")
                .flatMap(s => s.toString().split(";"))
                .map(s => s.trim())
                .filter(s => s.length > 0);
            if(emails.length == 0) throw fail("Aucun email.");
            if(emails.length > 200) throw fail("200 comptes maximum par envoi.");

            const email_correct = (s: string) => s.split("@")[1] == "etu.sorbonne-universite.fr";
            if(!emails.every(email_correct))
                throw fail(`Adresses hors etu.sorbonne-universite.fr : ${emails.filter(s => !email_correct(s)).join("; ")}`);

            const grad_year = parse_grad_year(text(data, "grad_year"));
            if(grad_year === null) throw fail("Année de diplôme invalide.");

            const people = emails.map(email => {
                const [pre, nom = ""] = email.split("@")[0].split(".");
                const clean = (s: string) => capFirst(s.replaceAll("_", " ").trim());
                return { email, prenom: clean(pre), nom: clean(nom) };
            });

            const created: { id: string, prenom: string, nom: string, login: string, email: string, token: string }[] = [];
            const delete_created = () => created.length
                ? db.delete(users).where(inArray(users.id, created.map(({ id }) => id)))
                : Promise.resolve();
            try{
                for(const { email, prenom, nom } of people){
                    // one by one so two people with the same name get different logins
                    const login = await unique_login(`${nom} ${prenom}`.replaceAll(" ", "-").toLowerCase());
                    const [user] = await db.insert(users).values({ prenom, nom, login, grad_year, email }).returning({ id: users.id });
                    created.push({ id: user.id, prenom, nom, login, email, token: await create_setup_token(user.id) });
                }
            }catch(error){
                console.error(error);
                await delete_created();
                throw fail(INTERNAL_ERROR, "INTERNAL_SERVER_ERROR");
            }

            // after the database writes: never hold a transaction open across the mail server
            try{
                await Promise.all(created.map(({ prenom, nom, login, email, token }) =>
                    sendCreationMail(email, login, nom, prenom, setup_link(context.url.origin, token))));
            }catch(error){
                console.error(error);
                await delete_created();
                throw fail("L'envoi des emails a échoué, aucun compte n'a été créé.", "INTERNAL_SERVER_ERROR");
            }
            return { logins: created.map(({ login }) => login) };
        },
    }),

    setAdmin: defineAction({
        accept: "form",
        handler: async (data, context) => {
            const me = admin(context);
            const id = text(data, "user_id");
            if(!is_id(id)) throw fail("Formulaire invalide.");
            const value = data.has("admin_rights_on");
            if(!value && id == me.id) throw fail("Vous ne pouvez pas retirer vos propres droits.");
            await write(() => db.update(users).set({ admin: value }).where(eq(users.id, id)));
        },
    }),

    deleteUser: defineAction({
        accept: "form",
        handler: async (data, context) => {
            const me = admin(context);
            const id = text(data, "user_id");
            if(!is_id(id)) throw fail("Formulaire invalide.");
            if(id == me.id) throw fail("Supprimez votre propre compte depuis « Mes informations ».");
            // admins must lose their rights first, as the page asks
            const [deleted] = await write(() => db.delete(users).where(and(eq(users.id, id), eq(users.admin, false))).returning({ id: users.id }));
            if(!deleted) throw fail("Retirez d'abord ses droits d'administrateur.");
        },
    }),
};
