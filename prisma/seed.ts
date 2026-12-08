// Seeds a fresh database with the users in a local JSON file (never committed):
//   DATABASE_URL=… SEED_USERS=path/to/users.json node prisma/seed.ts
// Each entry is a User with a clear-text `password`, hashed here.

import { readFileSync } from "node:fs"
import { hash_password } from "./hash_password.js"

if (!process.env.SEED_USERS) {
  console.error("Set SEED_USERS to a JSON file of users to create.")
  process.exit(1)
}
const userData = JSON.parse(readFileSync(process.env.SEED_USERS, "utf8"))

// after the check above, so a missing variable does not open a connection
const { default: db } = await import("../src/lib/db.ts")
const { new_user } = await import("../src/lib/user_defaults.ts")

console.log(`Start seeding ...`)
for (const p of userData) {
  const user = await db.orm.User.create(new_user({ ...p, password: await hash_password(p.password) }))
  console.log(`Created user ${p.login} with id: ${user.id}`)
}
console.log(`Seeding finished.`)
await db.close()
