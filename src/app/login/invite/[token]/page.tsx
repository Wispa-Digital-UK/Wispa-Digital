import { KeyRound } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Wordmark } from "@/components/ui/Wordmark";
import { InvitePanel } from "./InvitePanel";

export const metadata: Metadata = { title: "Accept your invite · Wispa Admin" };

export default function InvitePage({ params }: PageProps<"/login/invite/[token]">) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#f3f6f6] px-6 py-12 font-brand-body text-[#060b10]">
      <div aria-hidden="true" className="absolute top-0 left-1/2 size-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#5ce3df]/20 blur-[120px]" />
      <div className="relative w-full max-w-[440px]">
        <Wordmark tone="light" className="mx-auto mb-8 block text-center text-[28px]" />
        <div className="rounded-[28px] border border-[rgb(6_24_32/0.08)] bg-white p-8 shadow-[0_30px_70px_-40px_rgb(6_24_32/0.35)] sm:p-10">
          <div className="mb-6 grid size-12 place-items-center rounded-2xl bg-[#14b3bb]/10 text-[#087c82] ring-1 ring-[#14b3bb]/20">
            <KeyRound className="size-5" aria-hidden="true" />
          </div>
          <h1 className="mb-2 font-brand text-[30px] leading-tight font-bold tracking-[-0.02em]">You’re invited</h1>
          <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-[#e9eeee]" aria-hidden="true" />}>
            <InvitePanel params={params} />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-xs text-[#687681]">Restricted area. Access is logged.</p>
      </div>
    </main>
  );
}
