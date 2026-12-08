import db from '#lib/db'
import { with_lists } from '#lib/users'
import { INTERNAL_ERROR } from '#lib/utils'
import { is_object_id } from '#lib/validation'
import { MongoFieldFilter } from '@prisma/orm-mongo/query-ast/execution'

/** @type {import('./$types').PageServerLoad} */
export async function load({ locals, depends }) {
    depends("user:update");

    const loggedIn = locals.user ? true : false;

    let shared = db.orm.User
        .where({ sleeping: false })
        .where(MongoFieldFilter.neq("description", "TODO 😴")) // not the default value
        .where(MongoFieldFilter.lte("grad_year", new Date().getFullYear()));
    if(!loggedIn) shared = shared.where({ public_description: true });

    // awaited, not streamed: the page must be complete for back navigation to restore scroll
    const rows = await shared
        .select("id", "nom", "choisi", "grad_year", "prenom", "description", "upvotedByIds", "downvotedByIds")
        .orderBy({ grad_year: -1 })
        .all();

    const descs = rows.map(row => {
        const { id, nom, upvotedByIds, downvotedByIds, ...rest } = with_lists(row, ["upvotedByIds", "downvotedByIds"]);
        return {
            ...rest,
            // the profile link and family name are only for members
            ...(loggedIn ? { id, nom } : {}),
            upvotes: upvotedByIds.length,
            downvotes: downvotedByIds.length,
            weUpvoted: upvotedByIds.includes(locals.user?.id ?? ""),
            weDownvoted: downvotedByIds.includes(locals.user?.id ?? ""),
        }
    });

    return {
        descs,
    }
}

/**
 * Records how `voter` rates `target`'s advice. Both sides of each vote are kept, as the
 * Prisma 6 relations did: target.upvotedByIds and voter.upvotesIds (same for downvotes).
 * @param vote "up", "down", or null to withdraw the vote
 */
async function set_vote(voter: string, target: string, vote: "up" | "down" | null){
    await db.orm.User.where({ id: target }).update((u) => [
        vote == "up" ? u.upvotedByIds.addToSet(voter) : u.upvotedByIds.pull(voter),
        vote == "down" ? u.downvotedByIds.addToSet(voter) : u.downvotedByIds.pull(voter),
    ]);
    await db.orm.User.where({ id: voter }).update((u) => [
        vote == "up" ? u.upvotesIds.addToSet(target) : u.upvotesIds.pull(target),
        vote == "down" ? u.downvotesIds.addToSet(target) : u.downvotesIds.pull(target),
    ]);
}

/** the action shared by the three vote buttons */
function vote_action(vote: "up" | "down" | null){
    return async ({ request, locals }: { request: Request, locals: App.Locals }) => {
        if (!locals.user) return { creation_failure: "user logged out" };

        const data = await request.formData();
        const id = data.get("id")?.toString();
        if (!is_object_id(id))
            return { creation_failure: "form data incomplete" };

        try {
            await set_vote(locals.user.id, id, vote);
        } catch (error) {
            console.error(error);
            return { creation_failure: INTERNAL_ERROR }
        }

        return { creation_success: true };
    };
}

export const actions = {
    upvote: vote_action("up"),
    downvote: vote_action("down"),
    reset_vote: vote_action(null),
}
