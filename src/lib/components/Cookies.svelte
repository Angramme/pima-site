<script lang="ts">
    import { enhance } from '$app/forms';
    import { page } from '$app/state';
    import { getContext } from 'svelte';
    import type { Writable } from 'svelte/store';

    const cookies_accepted = getContext<Writable<boolean>>('cookies_accepted');
</script>

{#if (!$cookies_accepted) && !page.url.pathname.startsWith("/reglementation")}
    <div class="fixed inset-x-0 bottom-0 z-50 bg-muted">
        <div class="wrap">
            <div class="swiss-grid items-center gap-y-4 py-6">
                <p class="label col-span-4 text-sm md:col-span-3">Cookies</p>
                <p class="col-span-4 text-sm md:col-span-6">
                    Ce site utilise uniquement les cookies essentiels à son fonctionnement.
                    Voir la <a target="_blank" href="/reglementation/cookie_policy" >politique des cookies</a>.
                </p>
                <form method="post" action="/?/accept_cookies" use:enhance class="col-span-4 md:col-span-3 md:text-right">
                    <input type="hidden" name="cookies_accepted" value="true"/>
                    <button type="submit" class="btn">
                        J'accepte
                    </button>
                </form>
            </div>
        </div>
    </div>
{/if}
