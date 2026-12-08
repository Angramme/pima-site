import { getActionContext } from "astro:actions";
import { defineMiddleware, sequence } from "astro:middleware";
import { session_get_user } from "#lib/sessions";
import vercel_config from "../vercel.json";

// The security headers live in vercel.json, for the files Vercel serves itself (prerendered
// pages, images); they are added here to everything Astro renders, in development too.
// The Content-Security-Policy proper is a <meta> from Astro (astro.config.mjs).
const SECURITY_HEADERS = vercel_config.headers[0].headers;

const headers = defineMiddleware(async (_, next) => {
    const response = await next();
    for(const { key, value } of SECURITY_HEADERS) response.headers.set(key, value);
    return response;
});

// `pnpm dev:slow`: every page and action answers late, to see the spinners (src/components/Loading.astro)
const MOCK_DELAY = import.meta.env.DEV ? Number(process.env.MOCK_DELAY ?? 0) : 0;
const slow = defineMiddleware(async ({ isPrerendered }, next) => {
    if(MOCK_DELAY && !isPrerendered) await new Promise(resolve => setTimeout(resolve, MOCK_DELAY));
    return next();
});

const authenticate = defineMiddleware(async ({ cookies, url, locals, isPrerendered, redirect }, next) => {
    // prerendered pages are built once, for nobody in particular
    locals.user = isPrerendered ? null : await session_get_user(cookies);

    if(!locals.user && url.pathname.startsWith("/restricted"))
        return redirect(`/login?redirect=${encodeURIComponent(url.pathname)}`, 303);

    return next();
});

// Forms on every page (the cookie banner, "Déconnexion") post to whatever page they are on;
// run their action here and send the browser back with a GET, so a reload does not post again.
const GLOBAL_FORMS: Record<string, (url: URL) => string> = {
    acceptCookies: (url) => url.pathname + url.search.replace(/[?&]_action=[^&]*/, "").replace(/^&/, "?"),
    logout: () => "/",
};

const global_forms = defineMiddleware(async (context, next) => {
    const { action } = getActionContext(context);
    if(action?.calledFrom != "form" || !(action.name in GLOBAL_FORMS)) return next();
    await action.handler();
    return context.redirect(GLOBAL_FORMS[action.name](context.url), 303);
});

export const onRequest = sequence(headers, slow, authenticate, global_forms);
