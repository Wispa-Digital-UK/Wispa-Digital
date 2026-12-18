import "server-only";
import { randomBytes } from "node:crypto";
import { env } from "@/lib/env";

/** A random, unguessable token for a proposal's or invoice's public link (32 characters). */
export const newPublicToken = () => randomBytes(24).toString("base64url");

/** The page a customer opens to read, accept or decline a proposal. */
export const proposalLink = (token: string) => new URL(`/proposal/${token}`, env().NEXT_PUBLIC_SITE_URL).toString();

/** The page a customer opens to read and print an invoice. */
export const invoiceLink = (token: string) => new URL(`/invoice/${token}`, env().NEXT_PUBLIC_SITE_URL).toString();
