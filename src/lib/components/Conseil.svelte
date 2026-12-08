<script lang="ts">
    import Markdown from "#lib/components/Markdown.svelte";
    import { enhance } from "$app/forms";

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

    <form class="col-span-4 flex items-baseline gap-5 text-sm md:col-span-2 md:flex-col md:items-end md:gap-2" method="POST" use:enhance>
        <input type="hidden" name="id" value={user.id} />
        <p class=" {score > 0 ? '' : 'text-muted-foreground'}" title="Score">
            {score > 0 ? "+" : ""}{score}
        </p>
        {#if user.id}
            <div class="flex gap-4">
                <button
                    type="submit"
                    formaction={user.weUpvoted ? "?/reset_vote" : "?/upvote"}
                    aria-pressed={user.weUpvoted}
                    class="cursor-pointer {user.weUpvoted ? ' text-foreground' : 'text-muted-foreground hover:text-foreground'}"
                >↑ {user.upvotes}</button>
                <button
                    type="submit"
                    formaction={user.weDownvoted ? "?/reset_vote" : "?/downvote"}
                    aria-pressed={user.weDownvoted}
                    class="cursor-pointer {user.weDownvoted ? ' text-foreground' : 'text-muted-foreground hover:text-foreground'}"
                >↓ {user.downvotes}</button>
            </div>
        {/if}
    </form>
</article>
