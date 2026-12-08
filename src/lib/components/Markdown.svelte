<script lang="ts">
    import { display_mardkown } from "#lib/utils";
    import { marked } from "marked";
    import type { RendererObject } from 'marked';

    let { markdown } = $props();

    const renderer: RendererObject = {
        heading({ tokens }) {
            return `<h1 class="text-2xl mt-4">${this.parser.parseInline(tokens)}</h1>`;
        },
        hr() {
            return '<div style="text-align: center; margin: 1rem;">§</div>';
        },
        paragraph({ tokens }) {
            return `<div class="my-4">${this.parser.parseInline(tokens)}</div>`;
        },
        list({ items }) {
            const body = items.map((item) => this.listitem(item)).join("");
            return `<ul class="list-decimal ml-4 mb-3">${body}</ul>`;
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
    <div>[Chargement et sanitation de Markdown...]</div>
{:else}
    <p class="h-full">{@html renderedHtml}</p>
{/if}
