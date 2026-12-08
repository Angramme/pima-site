<script lang="ts">
    import { enhance } from "$app/forms";
    import { afterNavigate } from "$app/navigation";
    import Markdown from "#lib/components/Markdown.svelte";

    let { data, form } = $props();
    let profile = $derived(data.subject);

    let user_input: string | undefined = $state("");

    // came from another page of the site (e.g. conseils): back returns there, scroll included
    let came_from_site = $state(false);
    afterNavigate(({ from }) => { came_from_site = Boolean(from?.url); });

    function go_back(e: MouseEvent){
        if(!came_from_site) return;
        e.preventDefault();
        history.back();
    }

    function formatDate(dateString: string | Date | null | undefined): string {
        if (!dateString) return "—";
        return new Date(dateString).toLocaleDateString("fr-FR", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });
    }
</script>

{#snippet row(label: string, children: import("svelte").Snippet)}
    <div class="swiss-grid py-4">
        <dt class="col-span-4 mb-1 text-muted-foreground md:col-span-3 md:mb-0">{label}</dt>
        <dd class="col-span-4 md:col-span-9">{@render children()}</dd>
    </div>
{/snippet}

{#await profile}
    <p class="py-12 text-muted-foreground">Chargement…</p>
{:then profile}
    {#if profile}
        <header class="swiss-grid pt-24 pb-12 md:pt-40">
            <div class="col-span-4 mb-6 md:col-span-3 md:mb-0 md:pt-3">
                <a href="/restricted/anciens" onclick={go_back} class="label no-underline">← Retour</a>
            </div>
            <div class="col-span-4 md:col-span-9">
                <h1 class="display">{profile.prenom} {profile.nom ?? ""}</h1>
                <p class="mt-4">
                    {profile.choisi}
                    <span class="text-muted-foreground">· Promotion {profile.grad_year}</span>
                </p>
                {#if profile.admin}<p class="mt-2 text-sm text-muted-foreground">Administrateur</p>{/if}
                {#if profile.login}<p class="mt-2 font-mono text-sm text-muted-foreground">{profile.login}</p>{/if}
            </div>
        </header>

        <dl class="pt-4">
            {#snippet admis()}{profile.admis?.length ? profile.admis.join(", ") : "—"}{/snippet}
            {@render row("Admis", admis)}

            {#snippet travail()}{profile.travails?.length ? profile.travails.join(", ") : "—"}{/snippet}
            {@render row("Travail", travail)}

            {#if profile.moyenneL2 !== null || profile.moyenneL3 !== null}
                {#snippet moyennes()}
                    <span class="mr-8">L2 <span>{profile.moyenneL2 ?? "—"}</span></span>
                    <span>L3 <span>{profile.moyenneL3 ?? "—"}</span></span>
                {/snippet}
                {@render row("Moyennes", moyennes)}
            {/if}

            {#if profile.nationalite?.length}
                {#snippet nat()}{profile.nationalite.join(", ")}{/snippet}
                {@render row("Nationalité", nat)}
            {/if}

            {#if profile.email}
                {#snippet email()}<a href="mailto:{profile.email}">{profile.email}</a>{/snippet}
                {@render row("Email", email)}
            {/if}

            {#if profile.contact?.length}
                {#snippet contact()}
                    <ul>{#each profile.contact as c}<li>{c}</li>{/each}</ul>
                {/snippet}
                {@render row("Contact", contact)}
            {/if}

            {#snippet compte()}
                Créé le {formatDate(profile.createdAt)}{#if profile.updatedAt}, mis à jour le {formatDate(profile.updatedAt)}{/if}
            {/snippet}
            {@render row("Compte", compte)}
        </dl>

        <section class="swiss-grid py-16 md:py-24">
            <h2 class="label col-span-4 mb-6 md:col-span-3 md:mb-0">Parcours</h2>
            <div class="col-span-4 md:col-span-7">
                <Markdown markdown={profile.description} />
            </div>
        </section>

        {#if data.user?.admin}
            <section class="swiss-grid py-12">
                <h2 class="label col-span-4 mb-6 md:col-span-3 md:mb-0">Administration</h2>
                <div class="col-span-4 space-y-10 md:col-span-7">
                    {#if form?.error}<p class="text-swiss-red">Erreur : {form.error}</p>{/if}
                    {#if form?.success}<p>Modification enregistrée.</p>{/if}

                    <form method="POST" action="?/user_status_change" use:enhance class="flex flex-wrap gap-3">
                        <input name="user_id" type="hidden" value={profile.id} />
                        <button class="btn" name="admin_rights_on" disabled={profile.admin}>Donner les droits admin</button>
                        <button class="btn" name="admin_rights_off" disabled={!profile.admin || profile.id == data.user.id}>Retirer les droits admin</button>
                    </form>

                    <form method="POST" action="?/user_delete" use:enhance>
                        <input name="user_id" type="hidden" value={profile.id} />
                        <label for="confirm_login" class="block text-sm text-muted-foreground">
                            Pour supprimer ce compte, tapez son login <span class="font-mono text-foreground">{profile.login}</span>
                        </label>
                        <div class="mt-3 flex flex-wrap gap-3">
                            <input id="confirm_login" bind:value={user_input} type="text" autocomplete="off"
                                class="min-w-0 flex-1 border-0 bg-transparent py-2 outline-none" />
                            <button class="btn btn-danger" name="delete_user"
                                disabled={user_input != profile.login || profile.admin || profile.id == data.user.id}>Supprimer</button>
                        </div>
                    </form>
                </div>
            </section>
        {/if}
    {:else}
        <p class="py-24 text-2xl">Cette personne n'est pas répertoriée.</p>
    {/if}
{/await}
