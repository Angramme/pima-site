<script lang="ts">
	import { page } from '$app/state';
</script>

<section class="swiss-grid pt-24 pb-12 md:pt-40">
	<p class="label col-span-4 mb-6 md:col-span-3 md:mb-0 md:pt-3">Erreur</p>
	<div class="col-span-4 md:col-span-9">
		<h1 class="display">{page.status}</h1>
		<p class="mt-8 max-w-[60ch] text-lg">{page.error?.message}</p>
		<p class="mt-8"><a href="/">Retour à l'accueil</a></p>
	</div>
</section>
