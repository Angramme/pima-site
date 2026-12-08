import db from '#lib/db'
import { with_lists } from '#lib/users'

/** @type {import('./$types').PageServerLoad} */
export async function load({ locals, depends }) {
    depends("user:update");

    if(!locals.user) return { users: [] }; // user is not logged in...

    const admin = locals.user.admin;
    // hidden (sleeping) accounts are only listed for admins
    const visible = admin ? db.orm.User : db.orm.User.where({ sleeping: false });

    // awaited, not streamed: the page must be complete for back navigation to restore scroll
    const rows = await visible.select(
        // never login or password
        "id", "admin", "prenom", "nom", "email", "contact", "grad_year", "nationalite", "admis",
        "choisi", "description", "createdAt", "travails", "moyenneL2", "moyenneL3",
        // only shown to admins, removed below otherwise
        "updatedAt", "sleeping",
    ).all();

    const users = rows.map(row => {
        const { updatedAt, sleeping, ...user } = with_lists(row, ["contact", "nationalite", "admis", "travails"]);
        const for_admins: Partial<{ updatedAt: Date, sleeping: boolean }> = admin ? { updatedAt, sleeping } : {};
        return { ...user, ...for_admins };
    });

    return {
        users,
    }
}