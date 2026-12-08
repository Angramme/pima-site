<script lang="ts">
    import PageTitle from "#lib/components/PageTitle.svelte";

    let links = [
        ['Discord', 'https://discord.gg/S8NJDG84'],
        ['LinkedIn', 'https://www.linkedin.com/groups/8184888/'],
        ['Google Drive', '/restricted/external/Google Drive'],
    ];

    export let data: import("./$types").PageData;
</script>

<PageTitle title="Double majeure Mathématiques Informatique" banner="/img/banners/1.jpg">
    Anciens étudiants du parcours PIMA, Sorbonne Université. Site non officiel.
</PageTitle>

<section class="swiss-grid py-12">
    <h2 class="label col-span-4 mb-4 md:col-span-3 md:mb-0">À propos</h2>
    <div class="col-span-4 space-y-4 md:col-span-6">
        <p>
            Ce site est maintenu par les étudiants de la double majeure Mathématiques et
            Informatique de Sorbonne Université. Il rassemble des comptes rendus rédigés par
            les anciens, les démarches administratives, et des conseils pour les lettres de
            recommandation, de motivation et les CV.
        </p>
        <p>
            Vous y trouverez aussi les anciens de la PIMA qui ont intégré les écoles que vous
            visez. Une fois admis à votre tour, partagez votre expérience pour les promotions
            suivantes.
        </p>
        <p class="text-muted-foreground">
            {#await data.streamed.members_count then members}{members} membres,{/await}
            {#await data.streamed.ancien_count then anciens}dont {anciens} anciens.{/await}
            L'accès est réservé aux étudiants et anciens de la PIMA.
        </p>
    </div>
</section>

<section class="swiss-grid py-12">
    <h2 class="label col-span-4 mb-4 md:col-span-3 md:mb-0">Liens</h2>
    <ul class="col-span-4 space-y-1 md:col-span-6">
        {#each links as [name, link]}
            <li><a href={link}>{name}</a></li>
        {/each}
    </ul>
</section>

<section class="swiss-grid py-12">
    <h2 class="label col-span-4 mb-4 md:col-span-3 md:mb-0">Contribuer</h2>
    <p class="col-span-4 md:col-span-6">
        Suivez les instructions du
        <a target="_blank" rel="noopener" href="https://github.com/Angramme/pima-site">dépôt GitHub</a>.
        Pour le Google Drive, demandez les droits à un administrateur (listés sur la page
        <a href="/login">connexion</a>).
    </p>
</section>
