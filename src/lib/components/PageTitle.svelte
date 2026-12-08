<script lang="ts">
    // Page opening. With a banner, the photo is a tall column on the right (cols 8–12)
    // bleeding off the page edge, and the title sits at its foot in cols 4–7.
    let { title, banner = undefined, children = undefined }: { title: string, banner?: string, children?: import("svelte").Snippet } = $props();

    // Squares of the page background cut into the photo. The photo covers columns 8–12 and two
    // rows; a block is 2 columns by 1 row, which .banner-height makes an exact square.
    // [first column, row] within the photo. None touch the right edge, where the photo bleeds.
    type Square = [number, number];
    const PATTERNS: Square[][] = [
        [[1, 1]],
        [[1, 2]],
        [[3, 1]],
        [[3, 2]],
        [[1, 1], [3, 2]],
    ];

    // the same pattern for a given photo on every render, server and browser alike
    const pattern = $derived.by(() => {
        let hash = 0;
        for(const ch of banner ?? "") hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
        return PATTERNS[hash % PATTERNS.length];
    });
</script>

{#if banner}
    <header class="swiss-grid pt-12 pb-24 md:banner-height md:box-content md:pt-0">
        <div class="col-span-4 flex flex-col justify-end md:col-start-4 md:col-span-4 md:row-start-1 md:pb-1">
            <h1 class="display">{title}</h1>
            {#if children}
                <div class="mt-6 text-muted-foreground">
                    {@render children()}
                </div>
            {/if}
        </div>
        <!-- negative margins on a wrapper widen it to the page edge without widening the grid track -->
        <div class="relative col-span-4 -mx-4 mt-12 md:col-start-8 md:col-span-5 md:row-start-1 md:mx-0 md:mt-0 md:-mr-8 lg:-mr-12">
            <img src={banner} alt="" class="aspect-[3/2] w-full object-cover md:aspect-auto md:h-full" />
            <!-- same columns and gutters as the page; the bleed past column 12 is outside it -->
            <div class="absolute inset-y-0 left-0 right-8 hidden grid-cols-5 grid-rows-2 gap-6 md:grid lg:right-12" aria-hidden="true">
                {#each pattern as [col, row]}
                    <div class="bg-background" style="grid-column: {col} / span 2; grid-row: {row};"></div>
                {/each}
            </div>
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
