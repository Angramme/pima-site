<script lang="ts">
    import { display_mardkown } from "#lib/utils";
    import { marked } from "marked";
    import type { RendererObject } from 'marked';

    let { markdown } = $props();

    const renderer: RendererObject = {
        heading({ tokens }) {
            return `<h3 class="mt-8 mb-3 text-lg first:mt-0">${this.parser.parseInline(tokens)}</h3>`;
        },
        hr() {
            return '<div class="my-8"></div>';
        },
        paragraph({ tokens }) {
            return `<p class="my-4 first:mt-0">${this.parser.parseInline(tokens)}</p>`;
        },
        list({ items }) {
            const body = items.map((item) => this.listitem(item)).join("");
            return `<ul class="my-4 list-disc pl-5">${body}</ul>`;
        },
    };

    marked.use({ renderer });

    let renderedHtml = $state<string | undefined>(undefined);

    $effect(() => {
        display_mardkown(markdown).then((html) => {
            renderedHtml = html;
        });
    });
</script>

{#if renderedHtml === undefined}
    <div class="text-muted-foreground">Chargement…</div>
{:else}
    <div class="max-w-[68ch] leading-relaxed">{@html renderedHtml}</div>
{/if}
