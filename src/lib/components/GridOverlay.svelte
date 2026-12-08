<script lang="ts">
    // Dev only: press "g" to show the 12 column grid over the page.
    let visible = $state(false);

    function onkeydown(e: KeyboardEvent){
        const target = e.target as HTMLElement;
        if(e.key != "g" || e.metaKey || e.ctrlKey || e.altKey) return;
        if(target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
        visible = !visible;
    }
</script>

<svelte:window {onkeydown} />

{#if visible}
    <div class="pointer-events-none fixed inset-0 z-[100]" aria-hidden="true">
        <div class="wrap h-full">
            <div class="swiss-grid h-full">
                {#each Array(12) as _, i}
                    <div class="h-full bg-red-500/10 outline outline-1 outline-red-500/30 {i >= 4 ? 'hidden md:block' : ''}"></div>
                {/each}
            </div>
        </div>
    </div>
{/if}
