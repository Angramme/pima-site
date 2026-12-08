// Seeds an empty database with the users in a local JSON file (never committed):
//   DATABASE_URL=… SEED_USERS=path/to/users.json node scripts/seed.ts
// Each entry is a user (src/lib/db/schema.ts) with a clear-text `password`, hashed here.
// To move the existing site's accounts, use scripts/import-mongo.ts instead.
import { readFileSync } from "node:fs"
import { connect } from "../src/lib/db/client.ts"
import { users } from "../src/lib/db/schema.ts"
import { hash_password } from "../src/lib/passwords.ts"

if (!process.env.SEED_USERS || !process.env.DATABASE_URL) {
  console.error("Set SEED_USERS to a JSON file of users to create, and DATABASE_URL.")
  process.exit(1)
}
const people: (typeof users.$inferInsert)[] = JSON.parse(readFileSync(process.env.SEED_USERS, "utf8"))

const db = connect(process.env.DATABASE_URL, { max: 1 })
for (const p of people) {
  const [user] = await db.insert(users).values({ ...p, password: p.password ? await hash_password(p.password) : "" }).returning({ id: users.id })
  console.log(`Created user ${p.login} with id: ${user.id}`)
}
await db.$client.end()
