// Local development only: starts a throwaway in-memory MongoDB filled with fake
// alumni, then runs `vite dev` against it. Nothing here is used by production builds.
import { spawn, spawnSync } from "node:child_process"
import { MongoMemoryReplSet } from "mongodb-memory-server"
import { seed_mock_data } from "./mock-data.js"

// Prisma needs a replica set for writes on MongoDB
const replset = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
const DATABASE_URL = replset.getUri("pima")

const env = {
  ...process.env,
  DATABASE_URL,
  PASSWORD_HASH_SALT: process.env.PASSWORD_HASH_SALT ?? "dev",
  SMTP_USER: process.env.SMTP_USER ?? "dev",
  SMTP_PWD: process.env.SMTP_PWD ?? "dev",
}

const push = spawnSync("pnpm", ["exec", "prisma", "db", "push", "--skip-generate"], { env, stdio: "inherit" })
if (push.status !== 0) {
  await replset.stop()
  process.exit(push.status ?? 1)
}

process.env.DATABASE_URL = DATABASE_URL
await seed_mock_data()

const vite = spawn("pnpm", ["exec", "vite", "dev", ...process.argv.slice(2)], { env, stdio: "inherit" })

const stop = async (code) => {
  vite.kill()
  await replset.stop()
  process.exit(code)
}
vite.on("exit", (code) => stop(code ?? 0))
process.on("SIGINT", () => stop(0))
process.on("SIGTERM", () => stop(0))
