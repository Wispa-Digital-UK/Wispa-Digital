import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** How long an invite link works (admin team and client portal). */
export const INVITE_DAYS = 7;

/** A random 32-byte token for an invite link (43 characters, base64url). */
export const newInviteToken = () => randomBytes(32).toString("base64url");

/** What is stored for a token: its SHA-256, so a leaked table can't be turned back into links. */
export const hashInviteToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** The shape of a token in a link, checked before any lookup. */
export const INVITE_TOKEN = /^[\w-]{43}$/;
