"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { formObject, zodToFieldErrors } from "@/lib/actions";
import { getAuth } from "@/lib/auth";
import { clientIp, takeToken } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations/system";
import { isAdminEmail, recordLogin } from "@/services/admin-users";
import type { ActionResult, ActionState } from "@/types/actions";

const INVALID = "That email and password don't match an admin account.";

/** Only same-site admin paths are allowed as post-login destinations. */
function safeNext(next: string | undefined): string {
  if (next && next.startsWith("/admin") && !next.startsWith("//")) return next;
  return "/admin";
}

export async function signInAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    return { ok: false, message: "Enter your email and password.", fieldErrors: zodToFieldErrors(parsed.error) };
  }
  const { email, password, next } = parsed.data;

  const ip = await clientIp();
  if (!takeToken(`login:${ip}`, 20, 15 * 60_000) || !takeToken(`login:${email}`, 8, 15 * 60_000)) {
    return { ok: false, message: "Too many sign-in attempts. Please wait 15 minutes and try again." };
  }

  if (!(await isAdminEmail(email))) return { ok: false, message: INVALID };

  try {
    await getAuth().api.signInEmail({
      body: { email, password, rememberMe: true },
      headers: await headers(),
    });
  } catch (error) {
    if (error instanceof APIError) {
      return { ok: false, message: error.statusCode === 429 ? "Too many attempts. Please try again later." : INVALID };
    }
    console.error("[login] sign-in failed", error);
    return { ok: false, message: "Sign-in is unavailable right now. Please try again." };
  }

  await recordLogin(email).catch((error: unknown) => console.error("[login] could not record the sign-in", error));

  redirect(safeNext(next));
}
