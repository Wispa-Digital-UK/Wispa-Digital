import Link from "next/link";
import { AcceptInviteForm } from "@/components/forms/AcceptInviteForm";
import { INVITE_TOKEN } from "@/lib/invite-tokens";
import { getInvite } from "@/services/admin-users";
import type { InvitePanelProps } from "@/types/auth";

/** Reads the invite behind a Suspense boundary: who it is for, or why it no longer works. */
export async function InvitePanel({ params }: InvitePanelProps) {
  const { token } = await params;
  const invite = INVITE_TOKEN.test(token) ? await getInvite(token) : null;

  if (!invite || invite.expired) {
    return (
      <div className="space-y-5">
        <p className="rounded-2xl border border-danger-600/20 bg-danger-50 px-4 py-3 text-sm text-danger-700" role="alert">
          {invite?.expired
            ? "This invite has expired. Ask the person who invited you to send a new one."
            : "This invite link isn’t valid. It may have been used already, or replaced by a newer one."}
        </p>
        <Link href="/login" className="inline-flex text-sm font-medium text-[#087c82] hover:underline">
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mb-6 text-[15px] leading-relaxed text-[#687681]">
        Hi {invite.name}. Choose a password for <strong className="font-semibold text-[#060b10]">{invite.email}</strong>.
      </p>
      <AcceptInviteForm token={token} email={invite.email} />
    </>
  );
}
