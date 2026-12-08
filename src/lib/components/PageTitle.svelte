<script lang="ts">
    // Page opening. With a banner, the photo is a tall column on the right (cols 8–12)
    // bleeding off the page edge, and the title sits at its foot in cols 4–7.
    let { title, banner = undefined, children = undefined }: { title: string, banner?: string, children?: import("svelte").Snippet } = $props();

    // Cells of the photo filled with the page background, on the page's own grid: the photo's
    // 5 columns (8–12) by 4 rows, same gutters. [column, columns spanned, row, rows spanned].
    type Block = [number, number, number, number];
    const PATTERNS: Block[][] = [
        [[1, 1, 1, 2], [4, 2, 4, 1]],
        [[1, 2, 1, 1], [5, 1, 2, 3]],
        [[3, 3, 1, 1], [1, 1, 3, 2]],
        [[1, 1, 1, 1], [5, 1, 1, 2], [2, 2, 4, 1]],
        [[2, 1, 2, 2], [4, 2, 1, 1]],
    ];

    // the same pattern for a given photo on every render, server and browser alike
    const pattern = $derived.by(() => {
        let hash = 0;
        for(const ch of banner ?? "") hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
        return PATTERNS[hash % PATTERNS.length];
    });
</script>

{#if banner}
    <header class="swiss-grid pt-12 pb-24 md:h-[min(60vh,560px)] md:box-content md:pt-0">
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
            <div class="absolute inset-y-0 left-0 right-8 hidden grid-cols-5 grid-rows-4 gap-6 md:grid lg:right-12" aria-hidden="true">
                {#each pattern as [col, cols, row, rows]}
                    <!-- a block in the last column also covers the bleed to the page edge -->
                    <div
                        class="bg-background {col + cols > 5 ? '-mr-8 lg:-mr-12' : ''}"
                        style="grid-column: {col} / span {cols}; grid-row: {row} / span {rows};"
                    ></div>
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
