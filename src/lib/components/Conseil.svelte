<script lang="ts">
    import Markdown from "#lib/components/Markdown.svelte";
    import { enhance } from "$app/forms";
    import { ChevronUp, ChevronDown } from "@lucide/svelte";

    let { user } = $props();

    let isExpanded = $state(false);
    const isTruncated = $derived(user.description && user.description.length > 300);
    const score = $derived(user.upvotes - user.downvotes);
</script>

<article class="swiss-grid gap-y-6 py-12">
    <div class="col-span-4 md:col-span-3">
        <p class="">{user.prenom} {user.nom || ""}</p>
        <p class="mt-1 text-sm text-muted-foreground">Promotion {user.grad_year}</p>
        <p class="mt-4 text-sm">{user.choisi}</p>
        {#if user.id}
            <a href={`/restricted/anciens/${user.id}`} class="mt-4 inline-block text-sm">Profil →</a>
        {/if}
    </div>

    <div class="col-span-4 md:col-span-7">
        <div class="relative" class:max-h-64={isTruncated && !isExpanded} class:overflow-hidden={isTruncated && !isExpanded}>
            <Markdown markdown={user.description}></Markdown>
            {#if isTruncated && !isExpanded}
                <div class="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-background"></div>
            {/if}
        </div>
        {#if isTruncated}
            <button class="mt-4 cursor-pointer text-sm underline underline-offset-4" onclick={() => isExpanded = !isExpanded}>
                {isExpanded ? "Réduire" : "Lire la suite"}
            </button>
        {/if}
    </div>

    <!-- votes: chevron, score, chevron, flush right, on the first line of the entry -->
    <form
        class="col-span-4 flex h-7 items-center gap-2 md:col-span-2 md:col-start-11 md:justify-end"
        method="POST"
        use:enhance
    >
        <input type="hidden" name="id" value={user.id} />
        <button
            type="submit"
            formaction={user.weUpvoted ? "?/reset_vote" : "?/upvote"}
            disabled={!user.id}
            aria-pressed={user.weUpvoted}
            aria-label="Utile"
            title={user.id ? "Utile" : "Connectez-vous pour voter"}
            class="vote {user.weUpvoted ? 'vote-on' : ''}"
        ><ChevronUp class="size-4" strokeWidth={1.5} /></button>
        <span class="tabular-nums" title="{user.upvotes} pour, {user.downvotes} contre">{score > 0 ? "+" : ""}{score}</span>
        <button
            type="submit"
            formaction={user.weDownvoted ? "?/reset_vote" : "?/downvote"}
            disabled={!user.id}
            aria-pressed={user.weDownvoted}
            aria-label="Pas utile"
            title={user.id ? "Pas utile" : "Connectez-vous pour voter"}
            class="vote {user.weDownvoted ? 'vote-on' : ''}"
        ><ChevronDown class="size-4" strokeWidth={1.5} /></button>
    </form>
</article>

<style>
    .vote {
        display: grid;
        place-items: center;
        color: var(--muted-foreground);
        cursor: pointer;
    }
    .vote:hover:enabled,
    .vote-on {
        color: var(--foreground);
    }
    .vote:disabled {
        cursor: default;
    }
</style>
