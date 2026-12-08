// prisma/seed.ts

import { PrismaClient } from '@prisma/client'
import userData from "../src/data/initial-users.json" with { type: "json" }
import { randomBytes, scrypt } from "node:crypto"

const prisma = new PrismaClient()

// same format as hash_password in src/lib/sessions.ts, which cannot be imported here
// because it depends on SvelteKit's $app/env
async function hash_password(pwd) {
  const [N, r, p] = [2**15, 8, 1]
  const salt = randomBytes(16)
  const key = await new Promise((resolve, reject) =>
    scrypt(pwd, salt, 32, { N, r, p, maxmem: 64*1024*1024 }, (err, k) => err ? reject(err) : resolve(k)))
  return ["scrypt", N, r, p, salt.toString("base64"), key.toString("base64")].join("$")
}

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