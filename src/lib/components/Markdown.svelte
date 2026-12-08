<script lang="ts">
    import xss_module from "xss";
    // CommonJS package: at runtime its exports hang off the default import
    const xss = xss_module as unknown as typeof import("xss");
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

    // Allow the default safe tags plus the classes our renderer adds above.
    const whiteList = xss.getDefaultWhiteList();
    for(const tag of ["h3", "p", "ul", "ol", "li", "hr", "div", "code", "pre"])
        whiteList[tag] = [...(whiteList[tag] ?? []), "class"];
    const sanitizer = new xss.FilterXSS({ whiteList, stripIgnoreTagBody: ["script", "style"] });

    // Synchronous and identical on server and browser: entries are in the server HTML,
    // and have their full height on first render so back navigation restores scroll.
    const renderedHtml = $derived(sanitizer.process(marked.parse(markdown ?? "???", { async: false })));
</script>

<div class="max-w-[68ch] leading-relaxed">{@html renderedHtml}</div>
