<script lang="ts">
    // Page opening. With a banner, the photo is a tall column on the right (cols 8–12)
    // bleeding off the page edge, and the title sits at its foot in cols 4–7.
    let { title, banner = undefined, children = undefined }: { title: string, banner?: string, children?: import("svelte").Snippet } = $props();

    // Banners are shown as prints prerendered by scripts/print-banners.ts (keep WIDTHS in sync):
    // a halftone with spot colours, one set per colour scheme.
    const PRINT_WIDTHS = [640, 960, 1280];
    const print_name = $derived(banner?.match(/\/img\/banners\/([^/]+)\.\w+$/)?.[1]);
    const srcset = (theme: "light" | "dark") =>
        PRINT_WIDTHS.map(w => `/img/banners/print/${print_name}-${w}-${theme}.png ${w}w`).join(", ");
    // the photo is 5 columns plus the bleed on desktop (about 650px once the page stops
    // growing at 1440px), the full width on mobile
    const SIZES = "(min-width: 1440px) 650px, (min-width: 48rem) 45vw, 100vw";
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
            {#if print_name}
                <!-- a two-colour-style print: black halftone, green, orange and blue stencilled on top -->
                <picture>
                    <source media="(prefers-color-scheme: dark)" srcset={srcset("dark")} sizes={SIZES} />
                    <img srcset={srcset("light")} sizes={SIZES} src="/img/banners/print/{print_name}-1280-light.png" alt=""
                        class="aspect-[3/2] w-full object-cover md:aspect-auto md:h-full" />
                </picture>
            {:else}
                <img src={banner} alt="" class="aspect-[3/2] w-full object-cover md:aspect-auto md:h-full" />
            {/if}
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
