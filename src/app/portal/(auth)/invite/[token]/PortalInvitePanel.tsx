import Link from "next/link";
import { portalAcceptInviteAction } from "@/app/portal/actions";
import { AcceptInviteForm } from "@/components/forms/AcceptInviteForm";
import { INVITE_TOKEN } from "@/lib/invite-tokens";
import { getPortalInvite } from "@/services/portal-access";
import type { PortalInvitePanelProps } from "@/types/auth";

/** Reads the invite behind a Suspense boundary: who it is for, or why it no longer works. */
export async function PortalInvitePanel({ params }: PortalInvitePanelProps) {
  const { token } = await params;
  const invite = INVITE_TOKEN.test(token) ? await getPortalInvite(token) : null;

  if (!invite || invite.expired) {
    return (
      <div className="space-y-5">
        <p className="rounded-2xl border border-danger-600/20 bg-danger-50 px-4 py-3 text-sm text-danger-700" role="alert">
          {invite?.expired
            ? "This link has expired. Ask your Wispa contact to send a new one."
            : "This link isn’t valid. It may have been used already, or replaced by a newer one."}
        </p>
        <Link href="/portal/login" className="inline-flex text-sm font-medium text-[#087c82] hover:underline">
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mb-6 text-[15px] leading-relaxed text-[#34424c]">
        Hi {invite.name}. Choose a password for <strong className="font-semibold text-[#060b10]">{invite.email}</strong>. You&rsquo;ll sign in with this email.
      </p>
      <AcceptInviteForm token={token} email={invite.email} action={portalAcceptInviteAction} />
    </>
  );
}
