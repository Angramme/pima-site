// One-off: copies the accounts from the old MongoDB database into Postgres (Supabase).
//
//   MONGO_URL=mongodb+srv://… DATABASE_URL=postgres://… node scripts/import-mongo.ts [--dry-run] [--replace]
//
// DATABASE_URL: Supabase's direct or session pooler URL (port 5432): the import is one transaction.
// The tables must exist (`pnpm db:migrate`). MongoDB is only read, never written.
// --dry-run  does everything, prints the counts, and rolls back
// --replace  empties the Postgres tables first (to re-import at cutover after a rehearsal);
//            without it the import refuses to run on a database that already has users
//
// Copied: users (same ids, so profile links keep working; password hashes as they are),
// votes (from both sides of the old id lists), and setup links that have not expired.
// Not copied: sessions (everyone logs in again) and failed login attempts.
import { MongoClient, ObjectId } from "mongodb";
import { count, sql } from "drizzle-orm";
import { connect } from "../src/lib/db/client.ts";
import { login_attempts, sessions, setup_tokens, users, votes } from "../src/lib/db/schema.ts";

const dry_run = process.argv.includes("--dry-run");
const replace = process.argv.includes("--replace");
const { MONGO_URL, DATABASE_URL } = process.env;
if(!MONGO_URL || !DATABASE_URL){
    console.error("Set MONGO_URL (the old database) and DATABASE_URL (Supabase, port 5432).");
    process.exit(1);
}

type MongoUser = {
    _id: ObjectId, login: string, password?: string, admin?: boolean, sleeping?: boolean, public_description?: boolean,
    prenom?: string, nom?: string | null, email?: string | null, contact?: string[], grad_year?: number,
    nationalite?: string[], moyenneL2?: number | null, moyenneL3?: number | null, admis?: string[], choisi?: string,
    travails?: string[], description?: string,
    upvotesIds?: ObjectId[], upvotedByIds?: ObjectId[], downvotesIds?: ObjectId[], downvotedByIds?: ObjectId[],
    createdAt?: Date, updatedAt?: Date,
};
type MongoSetupToken = { token_hash: string, user_id: ObjectId, expiresAt: Date };

const mongo = new MongoClient(MONGO_URL);
const source = mongo.db();
const mongo_users = await source.collection<MongoUser>("User").find().toArray();
const mongo_tokens = await source.collection<MongoSetupToken>("SetupToken").find({ expiresAt: { $gt: new Date() } }).toArray();
await mongo.close();

// the one MongoDB address goes to the Sorbonne or the recovery email by its domain
const split_email = (email: string | null | undefined) => {
    const e = email?.trim().toLowerCase() || null;
    const sorbonne = !!e && /@(etu\.)?sorbonne-universite\.fr$/.test(e);
    return { sorbonne_email: sorbonne ? e : null, recovery_email: sorbonne ? null : e };
};
const unset_placeholder = (value: string | undefined, placeholder: string) => value == placeholder ? "" : value ?? "";

const ids = new Set(mongo_users.map(u => u._id.toHexString()));
const problems: string[] = [];

const user_rows = mongo_users.map((u) => {
    const id = u._id.toHexString();
    // Prisma 6 left optional fields and empty lists out of older documents; Postgres has defaults
    if(typeof u.grad_year != "number") problems.push(`${u.login}: no grad_year`);
    if(!u.prenom) problems.push(`${u.login}: no prenom`);
    const now = new Date();
    return {
        id, login: u.login, password: u.password ?? "",
        admin: u.admin ?? false, sleeping: u.sleeping ?? true, public_description: u.public_description ?? false,
        prenom: u.prenom ?? "", nom: u.nom ?? null, ...split_email(u.email), contact: u.contact ?? [],
        grad_year: u.grad_year ?? 0, nationalite: u.nationalite ?? [],
        moyenneL2: u.moyenneL2 ?? null, moyenneL3: u.moyenneL3 ?? null,
        // the old site's placeholders ("? 😴", "TODO 😴") become empty, shown as "—"
        admis: u.admis ?? [], choisi: unset_placeholder(u.choisi, "? 😴"), travails: u.travails ?? [],
        description: unset_placeholder(u.description, "TODO 😴"),
        createdAt: u.createdAt ?? now, updatedAt: u.updatedAt ?? u.createdAt ?? now,
    };
});

// Each vote was stored twice: in the voter's upvotesIds/downvotesIds and in the target's
// upvotedByIds/downvotedByIds. Either side counts; votes for or by deleted accounts are dropped.
const vote_map = new Map<string, { voter_id: string, target_id: string, value: number }>();
const conflicted = new Set<string>(); // up and down at once: kept as neither
let dangling = 0;
function add_vote(voter_id: string, target_id: string, value: number){
    if(!ids.has(voter_id) || !ids.has(target_id)){ dangling++; return; }
    const key = `${voter_id}>${target_id}`;
    if(conflicted.has(key)) return;
    if(vote_map.has(key) && vote_map.get(key)!.value != value){ conflicted.add(key); vote_map.delete(key); return; }
    vote_map.set(key, { voter_id, target_id, value });
}
for(const u of mongo_users){
    const id = u._id.toHexString();
    for(const t of u.upvotesIds ?? []) add_vote(id, t.toHexString(), 1);
    for(const t of u.downvotesIds ?? []) add_vote(id, t.toHexString(), -1);
    for(const v of u.upvotedByIds ?? []) add_vote(v.toHexString(), id, 1);
    for(const v of u.downvotedByIds ?? []) add_vote(v.toHexString(), id, -1);
}
const vote_rows = [...vote_map.values()];

// at most one setup link per user (the newest), as the new table allows
const token_rows = Object.values(Object.fromEntries(mongo_tokens
    .filter(t => ids.has(t.user_id.toHexString()))
    .sort((a, b) => a.expiresAt.getTime() - b.expiresAt.getTime())
    .map(t => [t.user_id.toHexString(), { token_hash: t.token_hash, user_id: t.user_id.toHexString(), expiresAt: t.expiresAt }])));

if(problems.length){
    console.error("These accounts cannot be imported as they are; fix them in MongoDB first:\n  " + problems.join("\n  "));
    process.exit(1);
}

const db = connect(DATABASE_URL, { max: 1 });
class Rollback extends Error {}
try{
    await db.transaction(async (tx) => {
        const [{ existing }] = await tx.select({ existing: count() }).from(users);
        if(existing > 0 && !replace) throw new Error(`The database already has ${existing} users: pass --replace to empty it first.`);
        if(replace) await tx.execute(sql`truncate ${votes}, ${sessions}, ${setup_tokens}, ${login_attempts}, ${users}`);

        // in batches: one statement has at most 65535 parameters
        for(let i = 0; i < user_rows.length; i += 500) await tx.insert(users).values(user_rows.slice(i, i + 500));
        for(let i = 0; i < vote_rows.length; i += 5000) await tx.insert(votes).values(vote_rows.slice(i, i + 5000));
        if(token_rows.length) await tx.insert(setup_tokens).values(token_rows);

        const [{ n_users }] = await tx.select({ n_users: count() }).from(users);
        const [{ n_votes }] = await tx.select({ n_votes: count() }).from(votes);
        console.log(`users: ${mongo_users.length} in MongoDB, ${n_users} in Postgres`);
        console.log(`  of which hidden: ${user_rows.filter(u => u.sleeping).length}, admins: ${user_rows.filter(u => u.admin).length}`);
        console.log(`  passwords: ${user_rows.filter(u => u.password.startsWith("scrypt$")).length} scrypt, ` +
            `${user_rows.filter(u => /^[0-9a-f]{64}$/.test(u.password)).length} pre-2026 (upgraded at their next login), ` +
            `${user_rows.filter(u => u.password == "").length} not chosen yet`);
        console.log(`votes: ${n_votes} (dropped ${dangling} mentions of deleted accounts, ${conflicted.size} pairs both up and down)`);
        console.log(`setup links still valid: ${token_rows.length}`);
        if(n_users != mongo_users.length) throw new Error("user counts differ");
        if(dry_run) throw new Rollback();
    });
    console.log("Imported.");
}catch(error){
    if(error instanceof Rollback) console.log("Dry run: rolled back, nothing written.");
    else{ console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }
}finally{
    await db.$client.end();
}
