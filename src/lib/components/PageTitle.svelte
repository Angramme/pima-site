<script lang="ts">
    import Banner from "#lib/components/Banner.svelte";

    let { title, banner = undefined, children = undefined }: { title: string, banner?: string, children?: import("svelte").Snippet } = $props();
</script>

<header class="swiss-grid pt-24 pb-12 md:pt-40">
    <h1 class="display col-span-4 md:col-start-4 md:col-span-9">{title}</h1>
    {#if children}
        <div class="col-span-4 mt-6 text-muted-foreground md:col-start-4 md:col-span-6">
            {@render children()}
        </div>
    {/if}
</header>
{#if banner}<Banner src={banner} />{/if}
