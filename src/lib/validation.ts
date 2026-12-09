// Server-side checks for user-submitted forms. Each parser returns either the
// cleaned values or a French error message to show next to the form.

export const LIMITS = {
    name: 100,
    short_text: 200,
    email: 254,
    description: 20_000,
    list_items: 30,
} as const;

/** first and last year of graduation that we accept */
function grad_year_range(){
    return [1990, new Date().getFullYear() + 6];
}

/** false for the 0 (and other stray values) some older accounts have: shown as "—" */
export function has_grad_year(year: number){
    return year >= grad_year_range()[0];
}

/** parses a graduation year, or returns null if it is not a plausible year */
export function parse_grad_year(raw: string | undefined): number | null {
    const year = Number(raw);
    const [min, max] = grad_year_range();
    return Number.isInteger(year) && year >= min && year <= max ? year : null;
}

const SORBONNE_EMAIL = /@(etu\.)?sorbonne-universite\.fr$/;

export const normalize_email = (email: string) => email.trim().toLowerCase();
export const is_email = (email: string) => email.length <= LIMITS.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
export const is_sorbonne_email = (email: string) => SORBONNE_EMAIL.test(normalize_email(email));

/**
 * The two addresses of an account, as typed: "" for none. Returns them normalised, or an error.
 * The Sorbonne one must be on the university's domain; the recovery one must not be, since
 * students lose their university address after graduating.
 */
export function parse_emails(sorbonne: string, recovery: string): Parsed<{ sorbonne_email: string | null, recovery_email: string | null }> {
    const s = normalize_email(sorbonne), r = normalize_email(recovery);
    if(s && !(is_email(s) && is_sorbonne_email(s)))
        return { ok: false, error: "L'email Sorbonne doit finir par @etu.sorbonne-universite.fr." };
    if(r && !is_email(r)) return { ok: false, error: "Email de secours invalide." };
    if(r && is_sorbonne_email(r))
        return { ok: false, error: "L'email de secours doit être une adresse personnelle : celle de la Sorbonne ne marche plus après le diplôme." };
    return { ok: true, value: { sorbonne_email: s || null, recovery_email: r || null } };
}

type Parsed<T> = { ok: true, value: T } | { ok: false, error: string };

/**
 * Parses the "Mes données" form of /restricted/user.
 * Lists arrive comma separated; empty averages are stored as null.
 */
export function parse_profile_form(data: FormData): Parsed<{
    prenom: string, nom: string, sorbonne_email: string | null, recovery_email: string | null, choisi: string, description: string,
    grad_year: number, moyenneL2: number | null, moyenneL3: number | null,
    admis: string[], contact: string[], nationalite: string[], travails: string[],
    public_description: boolean,
}> {
    const text = (k: string) => data.get(k)?.toString().trim() ?? "";
    const fail = (error: string) => ({ ok: false as const, error });

    const prenom = text("prenom");
    const nom = text("nom");
    if(prenom.length == 0) return fail("Le prénom est obligatoire.");
    if(prenom.length > LIMITS.name || nom.length > LIMITS.name) return fail(`Le nom et le prénom sont limités à ${LIMITS.name} caractères.`);

    const emails = parse_emails(text("sorbonne_email"), text("recovery_email"));
    if(!emails.ok) return emails;

    const choisi = text("choisi");
    if(choisi.length > LIMITS.short_text) return fail(`Le choix actuel est limité à ${LIMITS.short_text} caractères.`);

    const description = text("description");
    if(description.length > LIMITS.description) return fail(`La description est limitée à ${LIMITS.description} caractères.`);

    const grad_year = parse_grad_year(text("grad_year"));
    if(grad_year === null) return fail(text("grad_year") ? "Année de diplôme invalide." : "Indiquez votre année de diplôme.");

    const average = (k: string): number | null | undefined => {
        const raw = text(k).replace(",", ".");
        if(raw == "") return null;
        const n = Number(raw);
        return Number.isFinite(n) && n >= 0 && n <= 20 ? n : undefined;
    };
    const moyenneL2 = average("moyenneL2");
    const moyenneL3 = average("moyenneL3");
    if(moyenneL2 === undefined || moyenneL3 === undefined) return fail("Les moyennes doivent être comprises entre 0 et 20.");

    const lists: Record<string, string[]> = {};
    for(const k of ["admis", "contact", "nationalite", "travails"]){
        const items = text(k).split(",").map(x => x.trim()).filter(x => x.length > 0);
        if(items.length > LIMITS.list_items || items.some(x => x.length > LIMITS.short_text))
            return fail(`Chaque liste est limitée à ${LIMITS.list_items} éléments de ${LIMITS.short_text} caractères.`);
        lists[k] = items;
    }

    return { ok: true, value: {
        prenom, nom, ...emails.value, choisi, description, grad_year, moyenneL2, moyenneL3,
        admis: lists.admis, contact: lists.contact, nationalite: lists.nationalite, travails: lists.travails,
        public_description: data.has("public_description"),
    } };
}
