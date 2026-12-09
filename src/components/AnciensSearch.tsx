// The list of alumni with its search box. The whole list is rendered on the server;
// searching filters it in the browser.
import { useMemo, useState } from "preact/hooks";
import { ast_match, parse_ast } from "#lib/search";
import { has_grad_year } from "#lib/validation";

type Ancien = {
    id: string, admin: boolean, prenom: string, nom: string | null, choisi: string, travails: string[],
    grad_year: number, sleeping?: boolean, [field: string]: unknown,
};

export default function AnciensSearch({ users }: { users: Ancien[] }){
    const [search_term, setSearchTerm] = useState("");
    const [show_hint, setShowHint] = useState(false);

    const anciens = useMemo(() => {
        const ast = parse_ast(search_term);
        return users
            .map(u => u.admin ? { ...u, _admin: "admin" } : u)
            .filter(u => !ast || ast_match(ast, Object.values(u), u));
    }, [users, search_term]);

    return (
        <>
            <section class="swiss-grid pt-4">
                <label for="search" class="label col-span-4 mb-2 md:col-span-3 md:mb-0 md:pt-2">Recherche</label>
                <div class="col-span-4 md:col-span-9">
                    <input
                        id="search"
                        type="search"
                        placeholder="Nom, école, année…"
                        value={search_term}
                        onInput={(e) => setSearchTerm(e.currentTarget.value)}
                        class="field"
                    />
                    <div class="mt-4 flex flex-wrap items-baseline justify-between gap-4 text-sm text-muted-foreground">
                        <p>{anciens.length} résultat{anciens.length === 1 ? "" : "s"}</p>
                        <button class="cursor-pointer underline underline-offset-4" onClick={() => setShowHint(!show_hint)}>
                            {show_hint ? "Masquer l'aide" : "Recherche avancée"}
                        </button>
                    </div>

                    {show_hint && (
                        <div class="mt-8 grid gap-8 pt-8 text-sm md:grid-cols-9 md:gap-x-6">
                            <div class="md:col-span-5">
                                <p class="mb-3">Exemples</p>
                                <dl class="space-y-2">
                                    {[
                                        ["fred", "un nom ou un prénom"],
                                        ["admis : (poly | X)", "admis à l'X"],
                                        ["(admis:tele) & (grad_year:2023)", "admis à Télécom, promotion 2023"],
                                        ["(admis:tele) & (grad_year:>2022)", "admis à Télécom après 2022"],
                                        ["nationalite:(pl | polo)", "nationalité polonaise"],
                                        ["(moyenneL2&moyenneL3):>14", "au moins 15 en L2 et en L3"],
                                    ].map(([example, meaning]) => (
                                        <div><dt class="font-mono">{example}</dt><dd class="text-muted-foreground">{meaning}</dd></div>
                                    ))}
                                </dl>
                            </div>
                            <div class="md:col-span-4">
                                <p class="mb-3">Opérateurs</p>
                                <p class="text-muted-foreground"><span class="font-mono text-foreground">|</span> ou, <span class="font-mono text-foreground">&amp;</span> et, <span class="font-mono text-foreground">:</span> contient</p>
                                <p class="mt-6 mb-3">Champs</p>
                                <p class="font-mono text-muted-foreground">{Object.keys(users[0] ?? {}).join(", ")}</p>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            <section class="pt-16">
                <div class="swiss-grid label hidden pb-3 text-sm text-muted-foreground md:grid">
                    <span class="md:col-span-3">Nom</span>
                    <span class="md:col-span-3">Suite</span>
                    <span class="md:col-span-4">Travail</span>
                    <span class="md:col-span-2 md:text-right">PIMA</span>
                </div>
                <ul>
                    {anciens.map((a) => (
                        <li key={a.id}>
                            <a href={`/restricted/anciens/${a.id}`} class="swiss-grid group gap-y-1 py-4 no-underline hover:text-foreground">
                                {/* one line per cell, cut short with an ellipsis: every row has the same height */}
                                <span class="col-span-4 min-w-0 truncate md:col-span-3">
                                    {a.prenom} {a.nom || ""}
                                    {a.admin && <span class="label ml-2 text-muted-foreground">admin</span>}
                                    {a.sleeping && <span class="label ml-2 text-muted-foreground">caché</span>}
                                </span>
                                <span class="col-span-4 min-w-0 truncate md:col-span-3" title={a.choisi}>{a.choisi || "—"}</span>
                                <span class="col-span-4 min-w-0 truncate text-muted-foreground md:col-span-4" title={a.travails.join(", ")}>{a.travails.join(", ") || "—"}</span>
                                <span class="col-span-4 min-w-0 truncate text-muted-foreground md:col-span-2 md:text-right">{has_grad_year(a.grad_year) ? `${a.grad_year - 3}–${a.grad_year}` : "—"}</span>
                            </a>
                        </li>
                    ))}
                </ul>

                {anciens.length === 0 && (
                    <div class="swiss-grid py-16">
                        <p class="col-span-4 text-lg md:col-start-4 md:col-span-9">
                            {search_term ? `Aucun résultat pour « ${search_term} ».` : "Aucun ancien pour l'instant."}
                        </p>
                    </div>
                )}
            </section>
        </>
    );
}
