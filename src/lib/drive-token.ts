import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { env } from "@/lib/env";

/*
 * The Google sign-in is kept encrypted (AES-256-GCM), and tied to its account: one account's can't be put on another.
 */

/** The key from DRIVE_TOKEN_KEY: 32 bytes, as 64 hex characters or base64. Null when it is missing or isn't that. */
export function driveTokenKey(): Buffer | null {
  const text = env().DRIVE_TOKEN_KEY?.trim() ?? "";
  if (/^[0-9a-f]{64}$/i.test(text)) return Buffer.from(text, "hex");
  const bytes = Buffer.from(text, "base64");
  return /^[A-Za-z0-9+/_-]{43}=?$/.test(text) && bytes.length === 32 ? bytes : null;
}

export function sealToken(key: Buffer, googleId: string, token: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv).setAAD(Buffer.from(googleId));
  const data = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return ["v1", ...[iv, cipher.getAuthTag(), data].map((part) => part.toString("base64url"))].join(".");
}

/** Null when the key isn't the one it was encrypted with. */
export function openToken(key: Buffer, googleId: string, sealed: string): string | null {
  const [version, iv, tag, data] = sealed.split(".");
  if (version !== "v1" || !iv || !tag || !data) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"), { authTagLength: 16 }).setAAD(Buffer.from(googleId));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
