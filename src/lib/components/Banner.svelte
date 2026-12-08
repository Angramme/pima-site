<script lang="ts">
    // Photo aligned to the text columns (4–12), flush with the titles above it.
    const imgs_m = import.meta.glob("/static/img/banners/*");
    // @ts-ignore
    const imgs = Object.keys(imgs_m).map(k=>k.match(/\/static(.*)/)[1]);
    let { src = imgs[Math.floor(Math.random()*imgs.length)] }: { src?: string } = $props();
</script>

<div class="swiss-grid pb-16">
    <img
        loading="lazy"
        fetchpriority="low"
        class="col-span-4 aspect-[3/2] w-full object-cover md:col-start-4 md:col-span-9 md:aspect-[21/9]"
        {src}
        alt=""
    />
</div>
