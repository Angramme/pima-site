import type { APIRoute } from "astro";
import { CRON_SECRET } from "astro:env/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { forget_old_attempts } from "#lib/ratelimit";
import { delete_expired_sessions } from "#lib/sessions";
import { delete_expired_setup_tokens } from "#lib/setup_tokens";

// Called once a day by Vercel (the "crons" in vercel.json, production deployments only).
// It clears out expired rows, and in doing so keeps the Supabase project active: the free
// plan pauses a project after a week without database activity, and a quiet week would take
// the site down.
export const GET: APIRoute = async ({ request }) => {
    if(!authorized(request.headers.get("authorization"))) return new Response("Unauthorized", { status: 401 });

    const deleted = {
        sessions: await delete_expired_sessions(),
        setup_tokens: await delete_expired_setup_tokens(),
        login_attempts: await forget_old_attempts(),
    };
    console.log("daily cleanup", deleted);
    return Response.json({ deleted });
};

/** Vercel sends "Bearer <CRON_SECRET>"; without a secret set, only local development may call */
function authorized(header: string | null){
    if(!CRON_SECRET) return import.meta.env.DEV;
    // compared as digests: same length, and no timing hint about the secret
    const digest = (s: string) => createHash("sha256").update(s).digest();
    return timingSafeEqual(digest(header ?? ""), digest(`Bearer ${CRON_SECRET}`));
}
