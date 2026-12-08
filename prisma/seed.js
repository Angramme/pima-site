// prisma/seed.ts

import { PrismaClient } from '@prisma/client'
import userData from "../src/data/initial-users.json" with { type: "json" }
import { hash_password } from "./hash_password.js"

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