import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalInvitePanel } from "./PortalInvitePanel";

export const metadata: Metadata = { title: "Set your password" };

export default function PortalInvitePage({ params }: PageProps<"/portal/invite/[token]">) {
  return (
    <>
      <h1 className="mb-2 font-brand text-[26px] leading-tight font-bold tracking-[-0.02em]">Your portal is ready</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-[#e9eeee]" aria-hidden="true" />}>
        <PortalInvitePanel params={params} />
      </Suspense>
    </>
  );
}
