<script lang="ts">
    import { enhance } from '$app/forms';
    import { invalidate } from '$app/navigation';
    import { onMount } from 'svelte';
    import PageTitle from "#lib/components/PageTitle.svelte";
    import { dev } from '$app/env';

    export let form: import('./$types').ActionData;

    export let data: import('./$types').PageData;

    onMount(()=>{
        invalidate("user:update");
    })
</script>

<PageTitle title="Connexion" />

<section class="swiss-grid gap-y-16 pb-16">
    <form method="POST" use:enhance class="col-span-4 space-y-8 md:col-start-4 md:col-span-4">
        {#if form?.missing}<p class="text-swiss-red">Le login et le mot de passe sont obligatoires.</p>{/if}
        {#if form?.incorrect}<p class="text-swiss-red">Login ou mot de passe incorrect.</p>{/if}
        {#if form?.too_many}<p class="text-swiss-red">Trop de tentatives. Réessayez dans 15 minutes.</p>{/if}
        {#if form?.success}<p>Connexion réussie.</p>{/if}

        <div>
            <label for="user" class="field-label">Login</label>
            <input id="user" type="text" name="login" required autocomplete="username" class="field" value={form?.login ?? ""} />
        </div>
        <div>
            <label for="pwd" class="field-label">Mot de passe</label>
            <input id="pwd" type="password" name="password" required autocomplete="current-password" class="field" />
        </div>

        <div class="flex flex-wrap items-center gap-6 pt-2">
            <button type="submit" class="btn btn-primary">Se connecter</button>
            <p class="text-sm text-muted-foreground">
                Mot de passe oublié ? Demandez un nouveau lien à un administrateur.
            </p>
        </div>
        <p class="text-sm text-muted-foreground">
            En vous connectant, vous acceptez la <a href="/reglementation">réglementation</a>.
        </p>
        {#if dev}
            <p class="text-sm text-muted-foreground">
                Dev : <a href="/dev/login?as=admin" data-sveltekit-reload>se connecter en admin</a>
                · <a href="/dev/login?as=etudiant&redirect=/restricted/user" data-sveltekit-reload>en étudiant (compte caché)</a>
            </p>
        {/if}
    </form>

    <aside class="col-span-4 md:col-start-10 md:col-span-3">
        <h2 class="label mb-4">Obtenir un compte</h2>
        <p class="text-sm text-muted-foreground">Contactez l'un des administrateurs :</p>
        {#await data.streamed.admins}
            <p class="mt-4 text-sm text-muted-foreground">Chargement…</p>
        {:then admins}
            <ul class="mt-4 text-sm">
                {#each admins as { nom, prenom, email }}
                    <li class=" py-3">
                        {prenom} {nom}
                        {#if email}<br /><a href="mailto:{email}" class="text-muted-foreground">{email}</a>{/if}
                    </li>
                {/each}
            </ul>
        {:catch}
            <p class="mt-4 text-sm text-muted-foreground">Liste indisponible.</p>
        {/await}
    </aside>
</section>
