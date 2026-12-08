<script lang="ts">
    import type { ActionData, PageData } from "./$types";

    let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
    <!-- the token is in the URL, never send it to other sites -->
    <meta name="referrer" content="no-referrer" />
</svelte:head>

<h1>Choisir un mot de passe</h1>

{#if form?.success}
    <p>Mot de passe enregistré pour <strong>{form.login}</strong>.</p>
    <p><a href="/login">Se connecter</a></p>
{:else if !data.login || form?.invalid}
    <p>Ce lien n'est plus valable. Il a peut-être expiré ou déjà été utilisé.</p>
    <p>Demandez un nouveau lien à un administrateur.</p>
{:else}
    <p>Compte : <strong>{data.login}</strong></p>
    <form method="POST">
        <input type="hidden" name="token" value={data.token} />
        {#if form?.mismatch}<p class="error">Les deux mots de passe ne correspondent pas.</p>{/if}
        {#if form?.weak}<p class="error">{form.weak}</p>{/if}
        <label for="new_pwd">Nouveau mot de passe (12 caractères minimum)</label>
        <input id="new_pwd" name="new_pwd" type="password" minlength="12" autocomplete="new-password" required />
        <label for="rep_pwd">Confirmer</label>
        <input id="rep_pwd" name="rep_pwd" type="password" minlength="12" autocomplete="new-password" required />
        <button type="submit">Enregistrer</button>
    </form>
{/if}
