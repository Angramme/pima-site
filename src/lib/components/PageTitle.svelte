<script lang="ts">
    // Page opening. With a banner, the photo is a tall column on the right (cols 8–12)
    // bleeding off the page edge, and the title sits at its foot in cols 4–7.
    let { title, banner = undefined, children = undefined }: { title: string, banner?: string, children?: import("svelte").Snippet } = $props();
</script>

{#if banner}
    <header class="swiss-grid pt-12 pb-24 md:h-[min(45vh,400px)] md:box-content md:pt-0">
        <div class="col-span-4 flex flex-col justify-end md:col-start-4 md:col-span-4 md:row-start-1 md:pb-1">
            <h1 class="display">{title}</h1>
            {#if children}
                <div class="mt-6 text-muted-foreground">
                    {@render children()}
                </div>
            {/if}
        </div>
        <!-- negative margins on a wrapper widen it to the page edge without widening the grid track -->
        <div class="col-span-4 -mx-4 mt-12 md:col-start-8 md:col-span-5 md:row-start-1 md:mx-0 md:mt-0 md:-mr-8 lg:-mr-12">
            <!-- black and white with a little extra contrast, like a print rather than a desaturated photo -->
            <img src={banner} alt="" class="aspect-[3/2] w-full object-cover grayscale contrast-[1.15] brightness-[1.03] md:aspect-auto md:h-full" />
        </div>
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
