import { PrismaClient } from "@prisma/client"
import { hash_password } from "../prisma/hash_password.js"

// Fake people only. Log in as admin / admin-dev-password or etudiant / etudiant-dev-password.
const ACCOUNTS = [
  { login: "admin", password: "admin-dev-password", admin: true, prenom: "Alice", nom: "Martin", grad_year: 2021,
    nationalite: ["fr"], admis: ["X", "ENS Ulm"], choisi: "X", travails: ["INRIA"], moyenneL2: 16.2, moyenneL3: 17.1 },
  { login: "etudiant", password: "etudiant-dev-password", prenom: "Bruno", nom: "Lefèvre", grad_year: 2026,
    nationalite: ["fr"], admis: [], choisi: "? 😴", travails: [], sleeping: true },
]

const PEOPLE = [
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

const DESCRIPTION = (prenom, choisi) => `## Parcours

Après la L3 PIMA, ${prenom} a rejoint **${choisi}**.

- Préparer les oraux tôt
- Ne pas négliger l'anglais
- Demander conseil aux anciens

---

Les concours sur dossier valorisent beaucoup les projets personnels.`

export async function seed_mock_data() {
  const prisma = new PrismaClient()
  for (const { password, ...a } of ACCOUNTS) {
    await prisma.user.create({
      data: { ...a, password: await hash_password(password), email: `${a.login}@example.com`, sleeping: a.sleeping ?? false,
        description: a.sleeping ? undefined : DESCRIPTION(a.prenom, a.choisi), public_description: !a.sleeping },
    })
  }
  for (const [i, [prenom, nom, grad_year, nationalite, admis, choisi, travails, moyenneL2, moyenneL3]] of PEOPLE.entries()) {
    const login = `${nom}-${prenom}`.toLowerCase()
    await prisma.user.create({
      data: {
        login, password: "", prenom, nom, grad_year, nationalite, admis, choisi, travails, moyenneL2, moyenneL3,
        email: `${login}@example.com`, contact: [`linkedin.com/in/${login}`], sleeping: false,
        description: DESCRIPTION(prenom, choisi), public_description: i % 3 != 0,
      },
    })
  }
  await prisma.$disconnect()
  console.log(`[mock db] seeded ${ACCOUNTS.length + PEOPLE.length} fake users`)
}
