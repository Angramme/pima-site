<script lang="ts">
    import { page } from '$app/state';
    import Cookies from '#lib/components/Cookies.svelte';
    import Nav from '#lib/components/Nav.svelte';
    import GridOverlay from '#lib/components/GridOverlay.svelte';
    import { dev } from '$app/env';
    import { setContext } from 'svelte';
    import { writable } from 'svelte/store';
    import "../app.css";

    export let data: import('./$types').PageData;

    // Create a store and update it when necessary...
	const user = writable(data.user);
    const cookies_accepted = writable(Boolean(data.cookies_accepted));
	$: user.set(data.user);
    $: cookies_accepted.set(Boolean(data.cookies_accepted));

	// ...and add it to the context for child components to access
	setContext('user', user);
    setContext('cookies_accepted', cookies_accepted);
</script>

<svelte:head>
    <title>Æ PIMA{page.url.pathname == "/" ? "" : ` — ${decodeURIComponent(page.url.pathname.split("/").at(-1) ?? "")}`}</title>
</svelte:head>

<div class="flex min-h-screen flex-col">
    <Nav></Nav>
    {#if $user?.sleeping}
        <div class="wrap">
            <div class="swiss-grid py-6">
                <p class="label col-span-4 md:col-span-3">Compte caché</p>
                <p class="col-span-4 max-w-[60ch] md:col-span-9">
                    Votre profil n'est pas encore visible. Remplissez vos informations sur
                    <a href="/restricted/user">votre page</a> puis cliquez sur « Enregistrer ».
                </p>
            </div>
        </div>
    {/if}
    <main class="wrap grow pb-32">
        <slot/>
    </main>
    <footer class="wrap">
        <div class="swiss-grid py-8 text-sm text-muted-foreground">
            <p class="col-span-4 md:col-span-3">© 2023–{new Date().getFullYear()} Kacper Ozieblowski</p>
            <p class="col-span-4 mt-2 md:col-span-6 md:mt-0">
                Site non officiel des anciens du parcours PIMA, Sorbonne Université.
                En l'utilisant, vous acceptez la <a href="/reglementation">réglementation</a>.
            </p>
            <p class="col-span-4 mt-2 md:col-span-3 md:mt-0 md:text-right">
                <a href="https://github.com/Angramme/pima-site" target="_blank" rel="noopener">GitHub</a>
            </p>
        </div>
    </footer>
    <Cookies/>
    {#if dev}<GridOverlay />{/if}
</div>
