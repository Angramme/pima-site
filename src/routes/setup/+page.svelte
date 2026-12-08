<script lang="ts">
    import type { ActionData, PageData } from "./$types";
    import PageTitle from "#lib/components/PageTitle.svelte";

    let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
    <!-- the token is in the URL, never send it to other sites -->
    <meta name="referrer" content="no-referrer" />
</svelte:head>

<PageTitle title="Mot de passe" />

<section class="swiss-grid pb-16">
    <div class="col-span-4 space-y-8 md:col-start-4 md:col-span-4">
        {#if form?.success}
            <p class="text-lg">Mot de passe enregistré pour <span>{form.login}</span>.</p>
            <a href="/login" class="btn btn-primary no-underline">Se connecter</a>
        {:else if !data.login || form?.invalid}
            <p class="text-lg">Ce lien n'est plus valable : il a expiré ou a déjà été utilisé.</p>
            <p class="text-muted-foreground">Demandez un nouveau lien à un administrateur.</p>
        {:else}
            <p>Compte <span class="font-mono">{data.login}</span></p>
            <form method="POST" class="space-y-8">
                <input type="hidden" name="token" value={data.token} />
                {#if form?.mismatch}<p class="text-swiss-red">Les deux mots de passe ne correspondent pas.</p>{/if}
                {#if form?.weak}<p class="text-swiss-red">{form.weak}</p>{/if}
                <div>
                    <label for="new_pwd" class="field-label">Nouveau mot de passe — 12 caractères minimum</label>
                    <input id="new_pwd" name="new_pwd" type="password" minlength="12" autocomplete="new-password" required class="field" />
                </div>
                <div>
                    <label for="rep_pwd" class="field-label">Confirmer</label>
                    <input id="rep_pwd" name="rep_pwd" type="password" minlength="12" autocomplete="new-password" required class="field" />
                </div>
                <button type="submit" class="btn btn-primary">Enregistrer</button>
            </form>
        {/if}
    </div>
</section>
