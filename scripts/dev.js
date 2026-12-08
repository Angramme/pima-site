// Local development only: starts a throwaway in-memory MongoDB filled with fake
// alumni, then runs `vite dev` against it. Nothing here is used by production builds.
import { spawn, spawnSync } from "node:child_process"
import { MongoClient } from "mongodb"
import { MongoMemoryReplSet } from "mongodb-memory-server"

// a replica set, like MongoDB Atlas
const replset = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
const DATABASE_URL = replset.getUri("pima")

const env = {
  ...process.env,
  DATABASE_URL,
  PASSWORD_HASH_SALT: process.env.PASSWORD_HASH_SALT ?? "dev",
  SMTP_USER: process.env.SMTP_USER ?? "dev",
  SMTP_PWD: process.env.SMTP_PWD ?? "dev",
}

// the indexes production has (created by Prisma 6's `db push`)
const client = new MongoClient(DATABASE_URL)
const mongo = client.db()
await mongo.collection("User").createIndex({ login: 1 }, { unique: true })
await mongo.collection("Session").createIndex({ user_id: 1 }, { unique: true })
await mongo.collection("Session").createIndex({ token_hash: 1 })
await mongo.collection("SetupToken").createIndex({ token_hash: 1 })
await mongo.collection("LoginAttempt").createIndex({ key: 1, createdAt: 1 })
await client.close()

// seeded in a child process: it needs DATABASE_URL set before the Prisma client loads
const seed = spawnSync("node", ["scripts/mock-data.ts"], { env, stdio: "inherit" })
if (seed.status !== 0) {
  await replset.stop()
  process.exit(seed.status ?? 1)
}

const vite = spawn("pnpm", ["exec", "vite", "dev", ...process.argv.slice(2)], { env, stdio: "inherit" })

const stop = async (code) => {
  vite.kill()
  await replset.stop()
  process.exit(code)
}
vite.on("exit", (code) => stop(code ?? 0))
process.on("SIGINT", () => stop(0))
process.on("SIGTERM", () => stop(0))
