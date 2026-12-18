import { redirect } from "next/navigation";
import { portalSignInAction } from "@/app/portal/actions";
import { LoginForm } from "@/components/forms/LoginForm";
import { getPortalSession } from "@/lib/portal-auth";
import { firstParam } from "@/lib/utils";
import type { PortalLoginPanelProps } from "@/types/auth";

const notices: Record<string, string> = {
  expired: "Your session has ended. Please sign in again.",
  signedOut: "You've been signed out.",
  invited: "Your password is set. Sign in to open your portal.",
};

/** Reads the request (session, query string), so the page streams it in behind a Suspense boundary. */
export async function PortalLoginPanel({ searchParams }: PortalLoginPanelProps) {
  const params = await searchParams;
  if (await getPortalSession()) redirect("/portal");

  const notice = firstParam(params.invited)
    ? notices.invited
    : firstParam(params.signedOut)
      ? notices.signedOut
      : firstParam(params.session)
        ? notices.expired
        : null;
  return (
    <>
      {notice ? (
        <p className="mb-6 rounded-xl border border-[#14b3bb]/25 bg-[#14b3bb]/[0.08] px-4 py-3 text-sm text-[#087c82]" role="status">
          {notice}
        </p>
      ) : null}
      <LoginForm action={portalSignInAction} next={firstParam(params.next)} email={firstParam(params.email)} placeholder="you@company.com" />
    </>
  );
}
