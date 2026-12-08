<script lang="ts">
    import PageTitle from "#lib/components/PageTitle.svelte";
    import { getContext } from "svelte";
    import type { Writable } from "svelte/store";
    import Conseil from "#lib/components/Conseil.svelte";

    let { data } = $props();

    const user = getContext<Writable<App.Locals["user"]>>("user");

    function getNetScore(upvotes: number, downvotes: number) {
        return upvotes - downvotes;
    }
</script>

<PageTitle title="Conseils" banner="/img/banners/5.jpg">
    Parcours et conseils des anciens, classés par les votes des membres.
    {#if !$user}
        Vous ne voyez que les conseils partagés publiquement —
        <a data-sveltekit-preload-data="false" data-sveltekit-preload-code="false" href="/login">connectez-vous</a>
        pour tout voir.
    {/if}
</PageTitle>

{#await data.streamed.descs}
    <p class="py-12 text-muted-foreground">Chargement…</p>
{:then user_profiles}
    <div>
        {#each user_profiles.sort((a, b) => getNetScore(b.upvotes, b.downvotes) - getNetScore(a.upvotes, a.downvotes)) as des, i (des.id ?? i)}
            <Conseil user={des} />
        {/each}
    </div>
{/await}
