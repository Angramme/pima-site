import { randomBytes, scrypt } from "node:crypto"

// same format as hash_password in src/lib/sessions.ts, which cannot be imported
// outside SvelteKit because it depends on $app/env
export async function hash_password(pwd) {
  const [N, r, p] = [2**15, 8, 1]
  const salt = randomBytes(16)
  const key = await new Promise((resolve, reject) =>
    scrypt(pwd, salt, 32, { N, r, p, maxmem: 64*1024*1024 }, (err, k) => err ? reject(err) : resolve(k)))
  return ["scrypt", N, r, p, salt.toString("base64"), key.toString("base64")].join("$")
}
