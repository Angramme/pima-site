// Seeds a fresh database with the users in a local JSON file (never committed):
//   SEED_USERS=path/to/users.json pnpm prisma db seed
// Each entry is a User with a clear-text `password`, hashed here.

import { readFileSync } from "node:fs"
import { PrismaClient } from '@prisma/client'
import { hash_password } from "./hash_password.js"

if (!process.env.SEED_USERS) {
  console.error("Set SEED_USERS to a JSON file of users to create.")
  process.exit(1)
}
const userData = JSON.parse(readFileSync(process.env.SEED_USERS, "utf8"))

const prisma = new PrismaClient()

async function main() {
  console.log(`Start seeding ...`)

  for (const p of userData) {
    p.password = await hash_password(p.password); // store the hashed password
    const user = await prisma.user.create({
        data: p,
    })
    console.log(`Created user ${p.login} with id: ${user.id}`)
  }
  console.log(`Seeding finished.`)
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })