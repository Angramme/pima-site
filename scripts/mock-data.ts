// Fake people for the local database of scripts/dev.ts.
import { createHash } from "node:crypto"
import type { PgDatabase } from "drizzle-orm/pg-core"
import * as schema from "../src/lib/db/schema.ts"
import { users, votes } from "../src/lib/db/schema.ts"
import { hash_password } from "../src/lib/passwords.ts"

// Fake people only. Log in as admin / admin-dev-password or etudiant / etudiant-dev-password.
const ACCOUNTS = [
  { login: "admin", password: "admin-dev-password", admin: true, prenom: "Alice", nom: "Martin", grad_year: 2021,
    nationalite: ["fr"], admis: ["X", "ENS Ulm"], choisi: "X", travails: ["INRIA"], moyenneL2: 16.2, moyenneL3: 17.1 },
  { login: "etudiant", password: "etudiant-dev-password", prenom: "Bruno", nom: "Lefèvre", grad_year: 2026,
    nationalite: ["fr"], admis: [], choisi: "", travails: [], sleeping: true },
]

const PEOPLE: [string, string, number, string[], string[], string, string[], number, number][] = [
  ["Camille", "Dubois", 2019, ["fr"], ["Télécom Paris", "ENSTA"], "Télécom Paris", ["Thales", "Criteo"], 14.1, 15.0],
  ["Marek", "Kowalski", 2020, ["pl"], ["X", "Centrale"], "X", ["Jane Street"], 17.4, 17.9],
  ["Inès", "Benali", 2020, ["fr", "dz"], ["ENS Paris-Saclay"], "ENS Paris-Saclay", ["CNRS"], 16.0, 16.8],
  ["Lucas", "Moreau", 2021, ["fr"], ["Mines Paris", "Ponts"], "Mines Paris", ["Dassault Systèmes"], 15.2, 15.7],
  ["Sofia", "Rossi", 2022, ["it"], ["ENSAE", "Télécom Paris"], "ENSAE", ["BNP Paribas"], 15.8, 16.3],
  ["Hugo", "Laurent", 2022, ["fr"], ["Centrale", "Supélec"], "Centrale", ["Airbus"], 14.6, 15.4],
  ["Anna", "Nowak", 2023, ["pl", "fr"], ["X"], "X", ["Mistral AI"], 17.9, 18.2],
  ["Yanis", "Girard", 2023, ["fr"], ["ENSTA", "Télécom Paris"], "Télécom Paris", [], 14.0, 14.9],
  ["Léa", "Fontaine", 2024, ["fr"], ["ENS Lyon", "Master MVA"], "ENS Lyon", ["Owkin"], 16.5, 17.0],
  ["Tomás", "García", 2024, ["es"], ["Master Sorbonne"], "Master Sorbonne", ["Datadog"], 13.8, 14.5],
  ["Chloé", "Bernard", 2025, ["fr"], ["Mines Paris"], "Mines Paris", [], 15.5, 16.1],
]

const DESCRIPTION = (prenom: string, choisi: string) => `## Parcours

Après la L3 PIMA, ${prenom} a rejoint **${choisi}**.

- Préparer les oraux tôt
- Ne pas négliger l'anglais
- Demander conseil aux anciens

---

Les concours sur dossier valorisent beaucoup les projets personnels.`

// A few people write a lot: these stress the conseils layout. Indices into PEOPLE.
const LONG_WRITERS = new Set([1, 4, 8])

const LONG_DESCRIPTION = (prenom: string, choisi: string) => `## Parcours

Après la L3 PIMA, ${prenom} a rejoint **${choisi}**, mais le chemin n'a pas été direct. La première année de la double majeure a surtout servi à comprendre le rythme : deux licences en parallèle, des partiels qui tombent la même semaine, et des projets d'informatique qui demandent beaucoup plus de temps que prévu. La deuxième année a été plus sereine, une fois les bonnes habitudes prises.

## Préparer les dossiers

Le dossier compte énormément, souvent plus que ce que l'on imagine en L2. Voici ce qui a fait la différence :

- Commencer la lettre de motivation au moins deux mois avant la date limite, et la faire relire par plusieurs personnes, idéalement des anciens qui ont intégré l'école visée
- Garder une trace de tous les projets réalisés, même petits : un projet de compilation, un stage d'été, un article de blog technique, tout peut servir à illustrer une motivation
- Demander les lettres de recommandation tôt, et donner aux professeurs un résumé de ce que l'on veut mettre en avant
- Ne pas négliger les relevés de notes : certaines écoles demandent des documents traduits ou certifiés, ce qui prend du temps
- Préparer une version courte et une version longue du CV

## Les oraux

Les oraux sont très différents d'une école à l'autre. Certains jurys posent surtout des questions de mathématiques au tableau (algèbre linéaire, probabilités, parfois de la topologie), d'autres s'intéressent davantage au projet professionnel. Dans tous les cas, il faut savoir expliquer clairement pourquoi la double compétence mathématiques et informatique est un atout, et ce que l'on compte en faire.

Un conseil qui revient souvent : s'entraîner à voix haute, en conditions réelles, avec un chronomètre. Les anciens sont en général ravis d'organiser un oral blanc, il suffit de demander sur le Discord.

## Après l'admission

La transition vers l'école demande un peu d'adaptation. Le niveau en mathématiques de la PIMA est largement suffisant, mais certaines matières (physique, économie selon les écoles) peuvent demander un rattrapage pendant l'été. Les cours d'informatique, en revanche, sont souvent plus faciles grâce à la pratique acquise en licence.

## Ce que je referais autrement

- Partir en échange ou faire un stage de recherche dès la L2 si possible
- Participer davantage à la vie associative, qui compte dans les dossiers et pour le réseau
- Passer moins de temps à optimiser chaque note et plus de temps sur des projets personnels

---

N'hésitez pas à me contacter via la page des anciens si vous visez ${choisi}, je réponds volontiers aux questions sur le concours, la vie sur le campus ou les débouchés.`

export async function seed_mock_data(db: PgDatabase<any, typeof schema>) {
  for (const { password, ...a } of ACCOUNTS) {
    await db.insert(users).values({
      ...a, password: await hash_password(password), sleeping: a.sleeping ?? false,
      // etudiant has only its Sorbonne address: logging in asks for a recovery one
      sorbonne_email: `${a.login}@etu.sorbonne-universite.fr`, recovery_email: a.sleeping ? null : `${a.login}@example.com`,
      ...(a.sleeping ? {} : { description: DESCRIPTION(a.prenom, a.choisi), public_description: true }),
    })
  }
  for (const [i, [prenom, nom, grad_year, nationalite, admis, choisi, travails, moyenneL2, moyenneL3]] of PEOPLE.entries()) {
    const login = `${nom}-${prenom}`.toLowerCase()
    await db.insert(users).values({
      login, prenom, nom, grad_year, nationalite, admis, choisi, travails, moyenneL2, moyenneL3,
      sorbonne_email: `${login}@etu.sorbonne-universite.fr`, recovery_email: `${login}@example.com`, contact: [`linkedin.com/in/${login}`], sleeping: false,
      description: (LONG_WRITERS.has(i) ? LONG_DESCRIPTION : DESCRIPTION)(prenom, choisi), public_description: i % 3 != 0,
    })
  }

  // An account with a pre-2026 password hash (SHA3 of login + password + PASSWORD_HASH_SALT, "dev" here):
  // log in as ancien-format / ancien-format-password to check the upgrade to scrypt.
  const legacy = createHash("sha3-256").update("ancien-format" + "ancien-format-password" + "dev").digest("hex")
  await db.insert(users).values({
    login: "ancien-format", password: legacy, sleeping: false, public_description: true,
    prenom: "Ancien", grad_year: 2018, choisi: "ENS Ulm", description: DESCRIPTION("Ancien", "ENS Ulm"),
  })

  // a few votes, so the conseils are not all at zero
  const ids = Object.fromEntries((await db.select({ id: users.id, login: users.login }).from(users)).map(u => [u.login, u.id]))
  await db.insert(votes).values([
    { voter_id: ids["admin"], target_id: ids["kowalski-marek"], value: 1 },
    { voter_id: ids["dubois-camille"], target_id: ids["kowalski-marek"], value: 1 },
    { voter_id: ids["admin"], target_id: ids["rossi-sofia"], value: -1 },
  ])

  console.log(`[mock db] seeded ${ACCOUNTS.length + PEOPLE.length + 1} fake users`)
}
