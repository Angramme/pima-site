<script lang="ts">
    let { children } = $props();
</script>

<section class="swiss-grid pt-24 pb-12 md:pt-40">
    <p class="label col-span-4 mb-6 md:col-span-3 md:mb-0 md:pt-2">
        <a href="/reglementation" class="no-underline">Réglementation</a>
    </p>
    <div class="prose-swiss col-span-4 md:col-span-6">
        {@render children()}
    </div>
</section>
