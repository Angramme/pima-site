import type { APIRoute } from "astro";
import links_r from "#data/external-links.json";

const links: Record<string, string> = Object.assign({}, ...Object.values(links_r));

// members only (src/middleware.ts guards /restricted): the links are not public
export const GET: APIRoute = ({ params, redirect }) => {
    const link = params.slug && links[params.slug];
    if(!link) return new Response(`external link to ${params.slug} does not exist!`, { status: 404 });
    return redirect(link, 302);
};
