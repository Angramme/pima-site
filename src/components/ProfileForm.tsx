// "Profil": the profile form, with lists edited as chips and a live Markdown preview.
// Saves itself through actions.updateProfile shortly after each change, with a status in the corner;
// without JavaScript it is a plain form with a save button.
import { actions } from "astro:actions";
import { Check, Plus, X } from "lucide-preact";
import type { ComponentChildren } from "preact";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { render_markdown } from "#lib/markdown";
import { has_grad_year } from "#lib/validation";

export type Profile = {
    prenom: string, nom: string | null, sorbonne_email: string | null, recovery_email: string | null, grad_year: number, choisi: string,
    moyenneL2: number | null, moyenneL3: number | null, public_description: boolean, description: string,
    admis: string[], contact: string[], nationalite: string[], travails: string[],
};

type ListKey = "admis" | "contact" | "nationalite" | "travails";

const input = "flex h-10 w-full min-w-0 border-0 border-b border-foreground bg-background px-0 py-1 text-base outline-none placeholder:text-muted-foreground md:text-sm";
const label = "flex items-center gap-2 text-sm leading-none";

function Card({ title, description, children }: { title?: string, description?: string, children: ComponentChildren }){
    return (
        <div class="flex flex-col gap-6 pt-16">
            {title && (
                <div class="grid gap-1.5">
                    <h2 class="text-2xl leading-tight">{title}</h2>
                    <p class="text-sm text-muted-foreground">{description}</p>
                </div>
            )}
            <div class="space-y-6">{children}</div>
        </div>
    );
}

function Field(props: { id: string, label: string, value: string | number | null, onInput: (v: string) => void, type?: string, placeholder?: string, required?: boolean, step?: string, min?: string, max?: string }){
    const { id, label: text, value, onInput, ...rest } = props;
    return (
        <div class="space-y-2">
            <label class={label} for={id}>{text}</label>
            <input class={input} id={id} name={id} value={value ?? ""} onInput={(e) => onInput(e.currentTarget.value)}
                {...(rest as Record<string, unknown>)} />
        </div>
    );
}

const AUTOSAVE_DELAY_MS = 800;

type Status = "idle" | "saving" | "saved" | "error" | "no_consent";

/**
 * @param hidden the account is still hidden: the first save shows it (it needs the agreement ticked),
 * and the page reloads to drop the notice. A visible account has agreed before, so the box starts ticked.
 */
export default function ProfileForm({ profile, action, hidden }: { profile: Profile, action: string, hidden: boolean }){
    // a missing year (0 on some older accounts) starts as an empty field
    const [user, setUser] = useState({ ...profile, grad_year: has_grad_year(profile.grad_year) ? profile.grad_year : 0 });
    const [agreed, setAgreed] = useState(!hidden);
    const [status, setStatus] = useState<Status>("idle");
    const [error, setError] = useState<string | null>(null);
    const [drafts, setDrafts] = useState<Record<ListKey, string>>({ admis: "", contact: "", nationalite: "", travails: "" });
    // until hydration, the form is the plain one with its save button
    const [hydrated, setHydrated] = useState(false);
    useEffect(() => setHydrated(true), []);

    const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setUser(u => ({ ...u, [k]: v }));

    // Autosave. `edits` counts changes; a save that finds more edits than it started with saves again,
    // so the last change always reaches the server, and only one request runs at a time.
    const form = useRef<HTMLFormElement>(null);
    const edits = useRef(0);
    const saving = useRef(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const unsaved = useRef(false);

    async function save(){
        clearTimeout(timer.current);
        if(saving.current || !form.current) return;
        if(!form.current.legal_agreement.checked){ setStatus("no_consent"); return; }
        saving.current = true;
        setStatus("saving");
        const started = edits.current;
        const { error } = await actions.updateProfile(new FormData(form.current));
        saving.current = false;
        if(error){
            setError(error.message);
            setStatus("error");
            return; // kept unsaved: the next change tries again
        }
        if(edits.current != started) return save();
        unsaved.current = false;
        setError(null);
        setStatus("saved");
        if(hidden) location.reload();
    }

    const first_render = useRef(true);
    useEffect(() => {
        if(first_render.current){ first_render.current = false; return; }
        edits.current++;
        unsaved.current = true;
        setStatus(agreed ? "saving" : "no_consent");
        clearTimeout(timer.current);
        if(agreed) timer.current = setTimeout(save, AUTOSAVE_DELAY_MS);
    }, [user, agreed]);

    // leaving with a change not yet saved: the browser asks first
    useEffect(() => {
        const warn = (e: BeforeUnloadEvent) => { if(unsaved.current) e.preventDefault(); };
        addEventListener("beforeunload", warn);
        return () => removeEventListener("beforeunload", warn);
    }, []);

    // the description box grows with its text instead of scrolling
    const textarea = useRef<HTMLTextAreaElement>(null);
    useLayoutEffect(() => {
        const el = textarea.current;
        if(!el) return;
        el.style.height = "auto";
        el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
    }, [user.description]);

    const preview = useMemo(() => render_markdown(user.description), [user.description]);

    // Enter in a field: save now rather than after the delay
    function onSubmit(e: SubmitEvent){
        e.preventDefault();
        save();
    }

    function List({ k, title, placeholder }: { k: ListKey, title: string, placeholder: string }){
        const add = () => {
            const v = drafts[k].trim();
            if(v && !user[k].includes(v)) set(k, [...user[k], v]);
            setDrafts(d => ({ ...d, [k]: "" }));
        };
        return (
            <div class="space-y-2">
                <label class={label} for={`new_${k}`}>{title}</label>
                <div class="flex gap-2">
                    <input class={input} id={`new_${k}`} type="text" value={drafts[k]} placeholder={placeholder}
                        onInput={(e) => setDrafts(d => ({ ...d, [k]: e.currentTarget.value }))}
                        onKeyDown={(e) => { if(e.key == "Enter"){ e.preventDefault(); add(); } }} />
                    <button type="button" aria-label="Ajouter" onClick={add}
                        class="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center border bg-background hover:bg-accent">
                        <Plus class="h-4 w-4" />
                    </button>
                </div>
                <div class="mt-2 flex flex-wrap gap-2">
                    {user[k].map((item, i) => (
                        <span key={item} class="inline-flex items-center gap-1 whitespace-nowrap py-0.5 pr-3 text-sm">
                            {item}
                            <button type="button" aria-label="Retirer" class="ml-1 cursor-pointer hover:text-destructive"
                                onClick={() => set(k, user[k].filter((_, j) => j != i))}>
                                <X class="h-3 w-3" />
                            </button>
                        </span>
                    ))}
                </div>
                <input type="hidden" name={k} value={user[k].join(",")} />
            </div>
        );
    }

    return (
        <form ref={form} method="POST" action={action} onSubmit={onSubmit} class="account-form wide">

            <Card title="Informations personnelles" description="Informations de base vous concernant">
                <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <Field id="prenom" label="Prénom *" value={user.prenom} onInput={v => set("prenom", v)} required />
                    <Field id="nom" label="Nom" value={user.nom} onInput={v => set("nom", v)} />
                </div>
                <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <Field id="sorbonne_email" label="Email Sorbonne" type="email" placeholder="prenom.nom@etu.sorbonne-universite.fr"
                        value={user.sorbonne_email} onInput={v => set("sorbonne_email", v)} />
                    <Field id="recovery_email" label="Email de secours (personnel)" type="email"
                        value={user.recovery_email} onInput={v => set("recovery_email", v)} />
                </div>
                <p class="-mt-3 text-sm text-muted-foreground">
                    Les deux servent d'identifiant et reçoivent le lien « Mot de passe oublié ».
                </p>
                <Field id="grad_year" label="Année de diplôme" type="number" min="1990" max="2100" value={user.grad_year || ""} onInput={v => set("grad_year", Number(v))} />
                <Field id="choisi" label="Choix/Statut actuel" value={user.choisi} onInput={v => set("choisi", v)}
                    placeholder="ex: Programme de Master, Poste de travail, etc." />
            </Card>

            <Card title="Informations académiques" description="Votre parcours académique et vos réussites">
                <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <Field id="moyenneL2" label="Moyenne L2" type="number" step="0.01" min="0" max="20" placeholder="ex: 15,5"
                        value={user.moyenneL2} onInput={v => set("moyenneL2", v == "" ? null : Number(v))} />
                    <Field id="moyenneL3" label="Moyenne L3" type="number" step="0.01" min="0" max="20" placeholder="ex: 16,2"
                        value={user.moyenneL3} onInput={v => set("moyenneL3", v == "" ? null : Number(v))} />
                </div>
                {List({ k: "admis", title: "Universités acceptées", placeholder: "Ajouter le nom d'une université" })}
            </Card>

            <Card title="Contact et profil" description="Moyens de vous contacter et votre profil">
                {List({ k: "contact", title: "Informations de contact", placeholder: "Ajouter un moyen de contact (téléphone, réseaux sociaux, etc.)" })}
                {List({ k: "nationalite", title: "Nationalité", placeholder: "Ajouter une nationalité" })}
                {List({ k: "travails", title: "Emplois/Expérience professionnelle", placeholder: "Ajouter un emploi ou une expérience professionnelle" })}
            </Card>

            <Card title="Description" description="Parlez de vous en utilisant le formatage Markdown">
                <div class="flex items-center space-x-2">
                    <input type="checkbox" id="public_description" name="public_description" class="checkbox"
                        checked={user.public_description} onChange={(e) => set("public_description", e.currentTarget.checked)} />
                    <label class={label} for="public_description">Rendre la description publique</label>
                </div>
            </Card>

            {/* the editor alone uses the full page width: editor in columns 1–6, preview in 7–12,
                one rule in the gutter between them (between the two rows when stacked) */}
            <div class="wide grid grid-cols-4 gap-x-4 gap-y-12 md:grid-cols-12 md:gap-x-6">
                <div class="col-span-4 space-y-2 md:col-span-12 lg:col-span-6">
                    <label class={label} for="description">Description (Markdown)</label>
                    <textarea id="description" name="description" value={user.description} ref={textarea}
                        onInput={(e) => set("description", e.currentTarget.value)}
                        placeholder="Écrivez à propos de vous en utilisant le formatage Markdown..."
                        class="block min-h-60 w-full resize-none overflow-hidden border border-input bg-transparent px-3 py-2 font-mono text-sm leading-relaxed outline-none placeholder:text-muted-foreground" />
                    <p class="text-sm text-muted-foreground">
                        Formatage Markdown : **gras**, *italique*, `code`, [liens](url),
                        ![images](url), ## titres, - listes.
                    </p>
                </div>
                <div class="relative col-span-4 space-y-2 md:col-span-12 lg:col-span-6
                    before:absolute before:inset-x-0 before:-top-6 before:h-px before:bg-rule
                    lg:before:inset-x-auto lg:before:inset-y-0 lg:before:-left-3 lg:before:h-auto lg:before:w-px">
                    <span class={label}>Aperçu</span>
                    <div class="max-w-[68ch] leading-relaxed" dangerouslySetInnerHTML={{ __html: preview }} />
                </div>
            </div>

            <Card>
                <div class="flex items-start space-x-2">
                    <input type="checkbox" id="legal_agreement" class="checkbox mt-0.5" required
                        checked={agreed} onChange={(e) => setAgreed(e.currentTarget.checked)} />
                    <label for="legal_agreement" class="inline text-sm leading-relaxed">
                        <u>J'ai pris connaissance</u> de la réglementation{" "}
                        <a href="/reglementation" target="_blank" rel="noreferrer">ici</a>{" "}
                        et <u>je donne mon accord</u> pour l'utilisation de mes données ci-dessus.
                    </label>
                </div>
            </Card>

            {hydrated ? <SaveStatus status={status} error={error} /> : (
                <div class="flex justify-end">
                    <button type="submit"
                        class="inline-flex h-10 cursor-pointer items-center justify-center bg-primary px-8 text-sm text-primary-foreground hover:bg-primary/90">
                        Enregistrer les paramètres
                    </button>
                </div>
            )}
        </form>
    );
}

/** In the bottom right corner, on the page gutter, while the profile is being edited */
function SaveStatus({ status, error }: { status: Status, error: string | null }){
    const text = {
        idle: "Enregistrement automatique",
        saving: "Enregistrement…",
        saved: "Enregistré",
        error: `Non enregistré : ${error}`,
        no_consent: "Cochez l'accord en bas de la page pour enregistrer",
    }[status];
    return (
        <p role="status" aria-live="polite"
            class={`fixed right-4 bottom-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-2 bg-background py-1 text-sm md:right-8 lg:right-12
                ${status == "error" ? "text-swiss-red" : status == "saved" ? "text-foreground" : "text-muted-foreground"}`}>
            {status == "saving" && <span class="spinner" />}
            {status == "saved" && <Check class="size-4" strokeWidth={1.5} />}
            {text}
        </p>
    );
}
