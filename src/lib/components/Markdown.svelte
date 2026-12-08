<script lang="ts">
    import DOMPurify from "dompurify";
    import { browser } from "$app/env";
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

    // Synchronous, so entries have their full height on the first client render and
    // back navigation restores the scroll position. DOMPurify needs a DOM, so the
    // server renders nothing and the browser fills it in.
    const renderedHtml = $derived(
        browser ? DOMPurify.sanitize(marked.parse(markdown ?? "???", { async: false })) : ""
    );
</script>

<div class="max-w-[68ch] leading-relaxed">{@html renderedHtml}</div>
