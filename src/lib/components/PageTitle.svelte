<script lang="ts">
    // Page opening. With a banner, the photo spans the whole grid and the title is set on it,
    // very large, bold and in the background colour; the photo's lower edge cuts through the
    // bottom of the letters. The description follows under the photo, from column 4.
    let { title, banner = undefined, children = undefined }: { title: string, banner?: string, children?: import("svelte").Snippet } = $props();
</script>

{#if banner}
    <header class="pt-6 pb-16 md:pt-8 md:pb-24">
        <!-- the title is clipped by the photo's box: overflow-hidden is what cuts the letters -->
        <div class="banner-height relative overflow-hidden">
            <img src={banner} alt="" class="absolute inset-0 h-full w-full object-cover" />
            <h1 class="banner-title absolute inset-x-0 bottom-0 text-background">{title}</h1>
        </div>
        {#if children}
            <div class="swiss-grid mt-8">
                <div class="col-span-4 text-muted-foreground md:col-start-4 md:col-span-6">
                    {@render children()}
                </div>
            </div>
        {/if}
    </header>
{:else}
    <header class="swiss-grid pt-24 pb-12 md:pt-40">
        <h1 class="display col-span-4 md:col-start-4 md:col-span-9">{title}</h1>
        {#if children}
            <div class="col-span-4 mt-6 text-muted-foreground md:col-start-4 md:col-span-6">
                {@render children()}
            </div>
        {/if}
    </header>
{/if}
