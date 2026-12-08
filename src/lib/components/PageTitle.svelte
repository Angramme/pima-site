<script lang="ts">
    // Page opening. With a banner, the photo spans the whole grid and the title is set on it,
    // very large, bold and in the background colour; the photo's lower edge cuts through the
    // bottom of the letters. The description follows under the photo, from column 4.
    // The banner title fills the photo's width exactly, on one line.
    import { onMount } from "svelte";

    let { title, banner = undefined, children = undefined }: { title: string, banner?: string, children?: import("svelte").Snippet } = $props();

    // Width of the title in em. The server guesses it from the length (bold Helvetica averages
    // about 0.6em a letter); the browser measures the real width once the font is ready.
    let title_em = $state(0);
    const estimated_em = $derived(Math.max(title.length, 1) * 0.6);
    let title_span: HTMLSpanElement | undefined = $state();

    onMount(() => {
        document.fonts.ready.then(() => {
            if(!title_span) return;
            const size = parseFloat(getComputedStyle(title_span).fontSize);
            // + 0.04em: the measured width already subtracts the letter-spacing after the last
            // letter, which the eye does not; without it the last letter overflows
            title_em = title_span.getBoundingClientRect().width / size + 0.04;
        });
    });
</script>

{#if banner}
    <header class="pt-6 pb-16 md:pt-8 md:pb-24">
        <!-- the title is clipped by the photo's box: overflow-hidden is what cuts the letters -->
        <div class="banner-height relative overflow-hidden @container">
            <img src={banner} alt="" class="absolute inset-0 h-full w-full object-cover" />
            <!-- font size in container width units: the title stays exactly as wide as the photo -->
            <h1
                class="banner-title absolute inset-x-0 bottom-0 text-background"
                style="font-size: calc(100cqw / {title_em || estimated_em});"
            ><span bind:this={title_span}>{title}</span></h1>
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
