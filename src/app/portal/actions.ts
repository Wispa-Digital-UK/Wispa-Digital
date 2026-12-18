"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { formObject, runAction, zodToFieldErrors } from "@/lib/actions";
import { getAuth } from "@/lib/auth";
import { CONTACT_EMAIL } from "@/lib/contact";
import { clientIp, takeToken } from "@/lib/rate-limit";
import { portalForgotPasswordSchema } from "@/lib/validations/portal";
import { acceptInviteSchema, loginSchema } from "@/lib/validations/system";
import { isPortalEmail, recordPortalLogin, requestPortalPasswordHelp } from "@/services/portal";
import { acceptPortalInvite } from "@/services/portal-access";
import type { ActionResult, ActionState } from "@/types/actions";

const INVALID = "That email and password don't match a client account.";

/** Only portal paths are allowed as post-login destinations. */
function safeNext(next: string | undefined): string {
  if (next && next.startsWith("/portal") && !next.startsWith("/portal/login")) return next;
  return "/portal";
}

/** Signs a client in. Staff accounts are refused here, as client accounts are on the admin sign-in. */
export async function portalSignInAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    return { ok: false, message: "Enter your email and password.", fieldErrors: zodToFieldErrors(parsed.error) };
  }
  const { email, password, next } = parsed.data;

  const ip = await clientIp();
  if (!takeToken(`portal-login:${ip}`, 20, 15 * 60_000) || !takeToken(`portal-login:${email}`, 8, 15 * 60_000)) {
    return { ok: false, message: "Too many sign-in attempts. Please wait 15 minutes and try again." };
  }

  if (!(await isPortalEmail(email))) return { ok: false, message: INVALID };

  try {
    await getAuth().api.signInEmail({ body: { email, password, rememberMe: true }, headers: await headers() });
  } catch (error) {
    if (error instanceof APIError) {
      return { ok: false, message: error.statusCode === 429 ? "Too many attempts. Please try again later." : INVALID };
    }
    console.error("[portal] sign-in failed", error);
    return { ok: false, message: "Sign-in is unavailable right now. Please try again." };
  }

  await recordPortalLogin(email).catch((error: unknown) => console.error("[portal] could not record the sign-in", error));

  redirect(safeNext(next));
}

/** Forgot password: the team is asked to reset it. The answer is the same whether or not the address has a login. */
export async function portalForgotPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  const parsed = portalForgotPasswordSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    return { ok: false, message: "Enter the email you sign in with.", fieldErrors: zodToFieldErrors(parsed.error) };
  }
  const ip = await clientIp();
  if (!takeToken(`portal-forgot:${ip}`, 5, 15 * 60_000) || !takeToken(`portal-forgot:${parsed.data.email}`, 2, 60 * 60_000)) {
    return { ok: false, message: "We've already passed this on. Please wait a little before asking again." };
  }
  try {
    await requestPortalPasswordHelp(parsed.data.email);
  } catch (error) {
    console.error("[portal] password help request failed", error);
    return { ok: false, message: `That didn't go through. Please try again, or email ${CONTACT_EMAIL}.` };
  }
  return { ok: true, message: "If that address has a portal login, we've told the team. Someone will email you a new password within one working day." };
}

/** Sets a client's password from their invite link, then sends them to sign in with their email filled in. */
export async function portalAcceptInviteAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  const ip = await clientIp();
  if (!takeToken(`portal-invite:${ip}`, 10, 15 * 60_000)) {
    return { ok: false, message: "Too many attempts. Please wait 15 minutes and try again." };
  }
  return runAction(async () => {
    const input = acceptInviteSchema.parse(formObject(formData));
    const email = await acceptPortalInvite(input.token, input.password);
    redirect(`/portal/login?invited=1&email=${encodeURIComponent(email)}`);
  });
}

export async function portalSignOutAction(): Promise<void> {
  await getAuth()
    .api.signOut({ headers: await headers() })
    .catch((error: unknown) => console.error("[portal] sign-out failed", error));
  redirect("/portal/login?signedOut=1");
}
