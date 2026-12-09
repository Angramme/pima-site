// The welcome slides: one question at a time, on the grid. Shown after logging in to a hidden
// account (or one without a recovery email), and after choosing a password from a setup link.
// Each answer is saved as soon as the user continues.
import { actions } from "astro:actions";
import { useEffect, useRef, useState } from "preact/hooks";

export type StepId = "name" | "grad_year" | "choisi" | "travail" | "recovery_email" | "publish";

type Values = { prenom: string, nom: string, grad_year: string, choisi: string, travail: string, recovery_email: string };

type Step = {
    label: string, question: string, hint?: string,
    optional?: string, // the text of the button that skips it
    // always type="text": inputmode brings up the right keyboard, and the server checks the value
    fields: { key: keyof Values, label: string, inputmode?: "numeric" | "email", autocomplete?: "given-name" | "family-name" | "email" | "off", placeholder?: string }[],
};

/** @param graduated a student still in the L3 is asked about internships rather than a job */
const steps_text = (sorbonne_email: string | null, graduated: boolean): Record<Exclude<StepId, "publish">, Step> => ({
    name: {
        label: "Nom", question: "Comment vous appelez-vous ?",
        fields: [{ key: "prenom", label: "Prénom", autocomplete: "given-name" }, { key: "nom", label: "Nom", autocomplete: "family-name" }],
    },
    grad_year: {
        label: "Promotion", question: "En quelle année finissez-vous la L3 ?",
        hint: "L'année de votre diplôme de double majeure, passée ou à venir.",
        fields: [{ key: "grad_year", label: "Année", inputmode: "numeric", autocomplete: "off", placeholder: String(new Date().getFullYear()) }],
    },
    choisi: {
        label: "Suite", question: "Et après la double majeure ?", optional: "Passer",
        hint: "L'école, le master ou le poste que vous avez choisi.",
        fields: [{ key: "choisi", label: "Votre choix", autocomplete: "off", placeholder: "ENS Ulm, Master MVA, …" }],
    },
    travail: graduated ? {
        label: "Travail", question: "Où travaillez-vous aujourd'hui ?", optional: "Passer",
        hint: "Entreprises ou laboratoires, séparés par des virgules. Laissez vide si vous êtes encore en études.",
        fields: [{ key: "travail", label: "Entreprises, laboratoires", autocomplete: "off" }],
    } : {
        label: "Stages", question: "Avez-vous fait des stages ?", optional: "Passer",
        hint: "Entreprises ou laboratoires, séparés par des virgules.",
        fields: [{ key: "travail", label: "Entreprises, laboratoires", autocomplete: "off" }],
    },
    recovery_email: {
        label: "Email", question: "Une adresse email personnelle ?", optional: "Plus tard",
        hint: `${sorbonne_email ? `Votre adresse Sorbonne, ${sorbonne_email}, ne marchera plus après le diplôme. ` : ""}`
            + "Celle-ci sert aussi d'identifiant, et à recevoir un nouveau mot de passe si vous l'oubliez.",
        fields: [{ key: "recovery_email", label: "Email personnel", inputmode: "email", autocomplete: "email" }],
    },
});

const pad = (n: number) => String(n).padStart(2, "0");

/** the L3 ends in June: from July, that year's promotion has graduated */
function graduated(grad_year: string){
    const year = Number(grad_year), now = new Date();
    return year > 0 && (year < now.getFullYear() || (year == now.getFullYear() && now.getMonth() >= 6));
}

/**
 * @param steps every slide that applies to the account, in order
 * @param answered the ones it already has an answer for: skipped going forward, still reachable with "Retour"
 * @param next where to go once done (or for "Plus tard")
 */
export default function Onboarding({ steps: all_steps, answered: initially_answered, initial, sorbonne_email, next }: {
    steps: StepId[], answered: StepId[], initial: Values, sorbonne_email: string | null, next: string,
}){
    const [answered, setAnswered] = useState(new Set(initially_answered));
    const [current, setCurrent] = useState(() => all_steps
        .filter(s => s != "choisi" || graduated(initial.grad_year))
        .find(s => !answered.has(s)) ?? all_steps[0]);
    const [values, setValues] = useState(initial);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [agreed, setAgreed] = useState(false);
    const [done, setDone] = useState(false);
    const form = useRef<HTMLFormElement>(null);

    // "Et après la double majeure ?" only once they have graduated, by the year given on the slide before;
    // until then, internships instead of a job
    const has_graduated = graduated(values.grad_year);
    const steps = all_steps.filter(s => s != "choisi" || has_graduated);
    const id = current;
    const index = steps.indexOf(current);
    const texts = steps_text(sorbonne_email, has_graduated);

    // each slide starts with its first field focused
    useEffect(() => { form.current?.querySelector<HTMLInputElement>("input")?.focus(); }, [current, done]);

    /** to the next slide without an answer: the ones answered before are only seen going back */
    function advance(now_answered: Set<StepId>){
        setError(null);
        const following = steps.slice(index + 1).find(s => !now_answered.has(s));
        if(following) setCurrent(following);
        else if(steps.includes("publish")) setDone(true);
        else location.href = next;
    }

    async function submit(e: SubmitEvent){
        e.preventDefault();
        if(busy) return;
        setBusy(true);
        const { error } = id == "publish"
            ? await actions.publishProfile({ agreed: true })
            : await actions.saveOnboardingStep(Object.fromEntries(texts[id].fields.map(f => [f.key, values[f.key]])));
        setBusy(false);
        if(error) return setError(error.message);
        const now_answered = new Set(answered).add(id);
        setAnswered(now_answered);
        advance(now_answered);
    }

    if(done) return (
        <section class="swiss-grid slide-in min-h-[70svh] pt-24 pb-24 md:pt-40">
            <p class="label col-span-4 mb-6 md:col-span-3 md:mb-0">Bienvenue</p>
            <div class="col-span-4 md:col-span-6">
                <h1 class="display">Votre profil est visible.</h1>
                <p class="mt-4 max-w-[52ch] text-muted-foreground">
                    Racontez maintenant votre parcours et vos conseils : ils aident les étudiants qui suivent.
                </p>
                <div class="mt-12 flex flex-wrap items-center gap-6">
                    <a href="/restricted/user" class="btn btn-primary no-underline">Écrire mes conseils</a>
                    <a href={next} class="text-sm text-muted-foreground no-underline hover:text-foreground">Plus tard</a>
                </div>
            </div>
        </section>
    );

    const step = id == "publish" ? null : texts[id];
    return (
        <section class="swiss-grid min-h-[70svh] pt-24 pb-24 md:pt-40">
            {/* the same top on every slide (not centred), so the question stays in place */}
            <div class="label col-span-4 mb-6 md:col-span-3 md:mb-0 md:pt-2">
                <p class="tabular-nums">{pad(index + 1)} / {pad(steps.length)}</p>
                <p class="mt-1">{step?.label ?? "Publication"}</p>
            </div>

            {/* keyed by the step: each slide fades in */}
            <form key={id} ref={form} onSubmit={submit} class="slide-in col-span-4 md:col-span-6">
                <h1 class="display">{step?.question ?? "Rendre votre profil visible ?"}</h1>
                {step ? step.hint && <p class="mt-4 max-w-[52ch] text-muted-foreground">{step.hint}</p> : (
                    <p class="mt-4 max-w-[52ch] text-muted-foreground">
                        Votre nom, votre promotion et votre parcours ne seront visibles que par les membres connectés.
                        Plus tard, vous pourrez aussi montrer vos conseils aux visiteurs non connectés, depuis votre profil.
                    </p>
                )}

                {step ? (
                    <div class={`mt-12 grid gap-6 ${step.fields.length > 1 ? "md:grid-cols-2" : ""}`}>
                        {step.fields.map(f => (
                            <div>
                                <label for={f.key} class="field-label">{f.label}</label>
                                <input id={f.key} name={f.key} type="text" inputMode={f.inputmode}
                                    autocomplete={f.autocomplete} placeholder={f.placeholder}
                                    value={values[f.key]} onInput={(e) => { setError(null); setValues(v => ({ ...v, [f.key]: e.currentTarget.value })); }}
                                    class="field text-2xl placeholder:text-muted-foreground/50" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div class="mt-12 flex items-start gap-3">
                        <input type="checkbox" id="agreed" class="checkbox mt-1" checked={agreed} onChange={(e) => setAgreed(e.currentTarget.checked)} />
                        <label for="agreed" class="leading-relaxed">
                            J'ai lu la <a href="/reglementation" target="_blank" rel="noreferrer">réglementation</a> et
                            j'accepte que ces informations soient montrées aux membres.
                        </label>
                    </div>
                )}

                {error && <p class="mt-6 text-swiss-red">{error}</p>}

                <div class="mt-12 flex flex-wrap items-center gap-6">
                    <button type="submit" class="btn btn-primary" aria-busy={busy} disabled={id == "publish" && !agreed}>
                        {id == "publish" ? "Publier mon profil" : "Continuer"}
                    </button>
                    {step?.optional && <button type="button" onClick={() => advance(answered)} class="cursor-pointer text-sm text-muted-foreground hover:text-foreground">{step.optional}</button>}
                    {id == "publish" && <a href={next} class="text-sm text-muted-foreground no-underline hover:text-foreground">Plus tard</a>}
                    {index > 0 && (
                        <button type="button" onClick={() => { setError(null); setCurrent(steps[index - 1]); }}
                            class="cursor-pointer text-sm text-muted-foreground hover:text-foreground md:ml-auto">← Retour</button>
                    )}
                </div>
            </form>
        </section>
    );
}
