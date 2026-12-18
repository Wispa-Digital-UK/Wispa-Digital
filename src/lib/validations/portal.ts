import { z } from "zod";
import { idSchema, requiredText } from "@/lib/validations/common";

const email = z.email("Enter a valid email address").max(200).transform((v) => v.toLowerCase());

/** The portal's forgot-password form. */
export const portalForgotPasswordSchema = z.object({ email });

/** Staff giving one of a client's people portal access. */
export const portalInviteSchema = z.object({ name: requiredText("Name", 80), email });

/** Suspending a portal login or letting it sign in again. */
export const portalUserStatusSchema = z.object({ userId: idSchema, status: z.enum(["active", "suspended"]) });
