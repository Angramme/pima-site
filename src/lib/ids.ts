import { randomBytes } from "node:crypto";

/** a new user id: 24 hex characters, the shape of the MongoDB ObjectIds older accounts keep */
export const new_id = () => randomBytes(12).toString("hex");

/** true if the value has the shape of a user id */
export function is_id(value: unknown): value is string {
    return typeof value == "string" && /^[0-9a-f]{24}$/.test(value);
}
