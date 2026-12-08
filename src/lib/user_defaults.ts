// No imports on purpose: scripts/ and prisma/seed.ts load this file directly with Node.

/**
 * A complete new user document: the values Prisma 6 used to fill as defaults
 * (Prisma 8 has no stored defaults on MongoDB), plus the given fields.
 * The password stays "" until the user chooses one through their setup link.
 */
export function new_user(fields: { login: string, prenom: string, nom: string | null, grad_year: number, email?: string | null, [k: string]: unknown }){
    return {
        password: "",
        admin: false,
        sleeping: true,
        public_description: false,
        email: null,
        contact: [] as string[], nationalite: [] as string[], admis: [] as string[], travails: [] as string[],
        moyenneL2: null as number | null, moyenneL3: null as number | null,
        choisi: "? 😴",
        description: "TODO 😴",
        upvotesIds: [] as string[], upvotedByIds: [] as string[], downvotesIds: [] as string[], downvotedByIds: [] as string[],
        ...fields,
    };
}
