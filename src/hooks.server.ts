import type { Handle } from "@sveltejs/kit/hooks";
import { session_get_user } from "#lib/sessions"

// sent with every response; the Content-Security-Policy itself comes from SvelteKit (vite.config.js)
const SECURITY_HEADERS: Record<string, string> = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
};

export const handle: Handle = async ({ event, resolve }) => {
    const response = await authenticate({ event, resolve });
    for(const [name, value] of Object.entries(SECURITY_HEADERS)) response.headers.set(name, value);
    return response;
};

const authenticate: Handle = async ({ event, resolve }) => {
    if(event.locals.user) return resolve(event);

    const url = new URL(event.request.url);

    const user = await session_get_user(event.cookies);

    if(!user && url.pathname.startsWith("/restricted")){
        // clean url from sveltekit stuff
        const redir_url = url.pathname.endsWith("__data.json") ? 
            url.pathname.split("/").slice(0, -1).join("/")
            : url.pathname;
        return new Response('Redirect', {
            status: 303, 
            headers: { Location: `/login?redirect=${encodeURIComponent(redir_url)}` }});
    }

   
    event.locals.user = user;

    return resolve(event);
};
