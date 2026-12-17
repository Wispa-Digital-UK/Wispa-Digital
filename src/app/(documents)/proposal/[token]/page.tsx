import type { Metadata } from "next";
import { Suspense } from "react";
import { DocumentSkeleton } from "@/components/billing/DocumentSkeleton";
import { PublicProposal } from "@/components/billing/PublicProposal";

export const metadata: Metadata = { title: "Proposal" };

export default function ProposalLinkPage({ params }: PageProps<"/proposal/[token]">) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 print:max-w-none print:p-0">
      <Suspense fallback={<DocumentSkeleton />}>
        <PublicProposal params={params} />
      </Suspense>
    </main>
  );
}
