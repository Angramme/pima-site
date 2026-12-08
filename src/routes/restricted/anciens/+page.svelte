<script lang="ts">
    // import anciens_r from "#data/contact-anciens.json"

    import PageTitle from "#lib/components/PageTitle.svelte";
    import { parse_ast, ast_match } from "#lib/search";

    export let data: import('./$types').PageData;

    let search_term: string = "";
    $: ast_term = parse_ast(search_term);

    $: anciens_P = data.streamed.users
        .then(v=>
            v.map(d=>{
                // @ts-ignore
                if(d.admin) d._admin = "admin";
                return d;
            })
            // @ts-ignore
            .filter(o=>!ast_term ? true : ast_match(ast_term, Object.values(o), o)));

    let show_hint: boolean = false;
</script>

<PageTitle title="Anciens" banner="/img/banners/4.jpg">
    Les informations ont été fournies par les anciens eux-mêmes, avec leur consentement.
</PageTitle>

<section class="swiss-grid pt-4">
    <label for="search" class="label col-span-4 mb-2 md:col-span-3 md:mb-0 md:pt-2">Recherche</label>
    <div class="col-span-4 md:col-span-9">
        <input
            id="search"
            type="search"
            placeholder="Nom, école, année…"
            bind:value={search_term}
            class="field"
        />
        <div class="mt-4 flex flex-wrap items-baseline justify-between gap-4 text-sm text-muted-foreground">
            {#await anciens_P}
                <p>Recherche…</p>
            {:then anciens}
                <p>{anciens.length} résultat{anciens.length === 1 ? "" : "s"}</p>
            {/await}
            <button class="cursor-pointer underline underline-offset-4" on:click={()=>show_hint=!show_hint}>
                {show_hint ? "Masquer l'aide" : "Recherche avancée"}
            </button>
        </div>

        {#if show_hint}
            <div class="mt-8 grid gap-8 pt-8 text-sm md:grid-cols-9 md:gap-x-6">
                <div class="md:col-span-5">
                    <p class="mb-3">Exemples</p>
                    <dl class="space-y-2">
                        <div><dt class="font-mono">fred</dt><dd class="text-muted-foreground">un nom ou un prénom</dd></div>
                        <div><dt class="font-mono">admis : (poly | X)</dt><dd class="text-muted-foreground">admis à l'X</dd></div>
                        <div><dt class="font-mono">(admis:tele) &amp; (grad_year:2023)</dt><dd class="text-muted-foreground">admis à Télécom, promotion 2023</dd></div>
                        <div><dt class="font-mono">(admis:tele) &amp; (grad_year:&gt;2022)</dt><dd class="text-muted-foreground">admis à Télécom après 2022</dd></div>
                        <div><dt class="font-mono">nationalite:(pl | polo)</dt><dd class="text-muted-foreground">nationalité polonaise</dd></div>
                        <div><dt class="font-mono">(moyenneL2&amp;moyenneL3):&gt;14</dt><dd class="text-muted-foreground">au moins 15 en L2 et en L3</dd></div>
                    </dl>
                </div>
                <div class="md:col-span-4">
                    <p class="mb-3">Opérateurs</p>
                    <p class="text-muted-foreground"><span class="font-mono text-foreground">|</span> ou, <span class="font-mono text-foreground">&amp;</span> et, <span class="font-mono text-foreground">:</span> contient</p>
                    <p class="mt-6 mb-3">Champs</p>
                    {#await data.streamed.users then dat}
                        <p class="font-mono text-muted-foreground">{Object.keys(dat[0] ?? {}).join(", ")}</p>
                    {/await}
                </div>
            </div>
        {/if}
    </div>
</section>

<section class="pt-16">
    <div class="swiss-grid label hidden pb-3 text-sm text-muted-foreground md:grid">
        <span class="md:col-span-3">Nom</span>
        <span class="md:col-span-3">Suite</span>
        <span class="md:col-span-4">Travail</span>
        <span class="md:col-span-2 md:text-right">PIMA</span>
    </div>
    {#await anciens_P}
        <p class="py-6 text-muted-foreground">Chargement…</p>
    {:then anciens}
        <ul>
            {#each anciens as data (data.id)}
                <li class="">
                    <a href="/restricted/anciens/{data.id}" class="swiss-grid group gap-y-1 py-4 no-underline hover:text-foreground">
                        <span class="col-span-4 md:col-span-3">
                            {data.prenom} {data.nom || ''}
                            {#if data.admin}<span class="label ml-2 align-middle text-muted-foreground">admin</span>{/if}
                            {#if data.sleeping}<span class="label ml-2 align-middle text-muted-foreground">caché</span>{/if}
                        </span>
                        <span class="col-span-4 md:col-span-3">{data.choisi || "—"}</span>
                        <span class="col-span-4 text-muted-foreground md:col-span-4">{data.travails.join(', ') || "—"}</span>
                        <span class="col-span-4 text-muted-foreground md:col-span-2 md:text-right">{data.grad_year-3}–{data.grad_year}</span>
                    </a>
                </li>
            {/each}
        </ul>

        {#if anciens.length === 0}
            <div class="swiss-grid py-16">
                <p class="col-span-4 text-lg md:col-start-4 md:col-span-9">
                    {#if search_term}
                        Aucun résultat pour « {search_term} ».
                    {:else}
                        Aucun ancien pour l'instant.
                    {/if}
                </p>
            </div>
        {/if}
    {/await}
</section>
