// Password hashing. No Astro imports: scripts/ load this file directly with Node.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

export const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 1024;

// scrypt parameters, stored alongside each hash so they can be raised later
const SCRYPT_N = 2**15;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 32;
const SCRYPT_MAXMEM = 64*1024*1024;

function scrypt_async(pwd: string, salt: Buffer, N: number, r: number, p: number): Promise<Buffer> {
    return new Promise((resolve, reject) =>
        scrypt(pwd, salt, SCRYPT_KEYLEN, { N, r, p, maxmem: SCRYPT_MAXMEM },
            (err, key) => err ? reject(err) : resolve(key)));
}

/**
 * Returns an error message if the password is not acceptable as a new password, null otherwise
 */
export function check_new_password(pwd: string): string | null {
    if(pwd.length < MIN_PASSWORD_LENGTH) return `Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`;
    if(pwd.length > MAX_PASSWORD_LENGTH) return "Le mot de passe est trop long.";
    return null;
}

/**
 * hashes password with scrypt and a random per-user salt
 * @returns "scrypt$N$r$p$salt$hash"
 */
export async function hash_password(pwd: string){
    const salt = randomBytes(16);
    const key = await scrypt_async(pwd, salt, SCRYPT_N, SCRYPT_R, SCRYPT_P);
    return ["scrypt", SCRYPT_N, SCRYPT_R, SCRYPT_P, salt.toString("base64"), key.toString("base64")].join("$");
}

/**
 * The pre-2026 hash: a single SHA3-256 round. Only used to verify, and then upgrade, old passwords.
 */
function legacy_hash_password(usr: string, pwd: string, salt: string){
    const hash = createHash('sha3-256');
    hash.update(usr+pwd+salt);
    return hash.digest();
}

/**
 * Verifies a password against a stored hash
 * @param legacy_salt PASSWORD_HASH_SALT, for hashes from before 2026
 * @returns ok: password matches, rehash: the stored hash is outdated and should be replaced
 */
export async function verify_password(login: string, pwd: string, stored: string, legacy_salt: string){
    if(stored.startsWith("scrypt$")){
        const [, N, r, p, salt, key] = stored.split("$");
        const expected = Buffer.from(key, "base64");
        const actual = await scrypt_async(pwd, Buffer.from(salt, "base64"), Number(N), Number(r), Number(p));
        const ok = actual.length == expected.length && timingSafeEqual(actual, expected);
        return { ok, rehash: ok && Number(N) < SCRYPT_N };
    }
    if(/^[0-9a-f]{64}$/.test(stored) && legacy_salt){
        const ok = timingSafeEqual(legacy_hash_password(login, pwd, legacy_salt), Buffer.from(stored, "hex"));
        return { ok, rehash: ok };
    }
    // e.g. "" for accounts that have not chosen a password yet
    return { ok: false, rehash: false };
}

/**
 * sha256 of a random token, what we store in the database instead of the token itself
 */
export function hash_token(token: string){
    return createHash("sha256").update(token).digest("hex");
}

/**
 * @returns a new unguessable token, safe to put in cookies and URLs
 */
export function new_token(){
    return randomBytes(32).toString("base64url");
}
