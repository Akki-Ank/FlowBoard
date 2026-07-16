/**
 * Opaque token utilities. Raw values travel to the client exactly once;
 * only SHA-256 hashes are persisted, so a database leak exposes nothing.
 */
import { createHash, randomBytes } from "node:crypto";
import { customAlphabet } from "nanoid";

export function generateOpaqueToken(): string {
  return randomBytes(48).toString("hex");
}

export function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

/** Unambiguous alphabet (no 0/O/1/I) for human-typed workspace join codes. */
const joinCodeAlphabet = customAlphabet("ABCDEFGHJKMNPQRSTUVWXYZ23456789", 8);
export const generateJoinCode = (): string => joinCodeAlphabet();

const slugSuffix = customAlphabet("abcdefghijkmnpqrstuvwxyz23456789", 6);

/** URL-safe workspace slug with a short random suffix to guarantee uniqueness. */
export function generateSlug(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "workspace"}-${slugSuffix()}`;
}
