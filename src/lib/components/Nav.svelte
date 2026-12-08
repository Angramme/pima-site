<script lang="ts">
    import { getContext } from "svelte";
    import { page } from "$app/state";
    import type { Writable } from "svelte/store";

    const pages: string[][] = [
        ["/", "Accueil"],
        ["/restricted/anciens", "Anciens"],
        ["/conseils", "Conseils"],
        ["/restricted/external/Google Drive", "Drive"],
    ];

    const user = getContext<Writable<App.Locals["user"]>>("user");

    const is_current = (link: string) =>
        link == "/" ? page.url.pathname == "/" : page.url.pathname.startsWith(link);
</script>

<header class="sticky top-0 z-40 bg-background">
    <div class="wrap">
    <nav class="swiss-grid items-baseline py-6">
        <a href="/" class="col-span-4 text-base tracking-tight no-underline hover:text-foreground md:col-span-3">
            Æ PIMA
        </a>
        <ul class="col-span-4 mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm md:col-span-6 md:mt-0">
            {#each pages as [link, name]}
                <li>
                    <a
                        data-sveltekit-preload-data="false"
                        data-sveltekit-preload-code="false"
                        href={link}
                        aria-current={is_current(link) ? "page" : undefined}
                        class="no-underline {is_current(link) ? '' : 'text-muted-foreground hover:text-foreground'}"
                    >
                        {name}
                    </a>
                </li>
            {/each}
        </ul>
        <div class="col-span-4 mt-3 flex gap-x-6 text-sm md:col-span-3 md:mt-0 md:justify-end">
            {#if $user}
                <span>{$user.prenom}</span>
                <a
                    data-sveltekit-preload-data="false"
                    data-sveltekit-preload-code="false"
                    href="/restricted/user"
                    aria-current={is_current('/restricted/user') ? "page" : undefined}
                    class="no-underline {is_current('/restricted/user') ? '' : 'text-muted-foreground hover:text-foreground'}"
                >Mes informations</a>
                <form method="POST" action="/?/disconnect">
                    <button type="submit" class="cursor-pointer text-muted-foreground hover:text-foreground">Déconnexion</button>
                </form>
            {:else}
                <a
                    data-sveltekit-preload-data="false"
                    data-sveltekit-preload-code="false"
                    href="/login"
                    class="no-underline"
                >Connexion</a>
            {/if}
        </div>
    </nav>
    </div>
</header>
