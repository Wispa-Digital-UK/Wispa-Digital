import type { Metadata } from "next";
import { Suspense } from "react";
import { DocumentSkeleton } from "@/components/billing/DocumentSkeleton";
import { PublicInterviewCard } from "@/components/careers/PublicInterviewCard";

export const metadata: Metadata = { title: "Your interview" };

export default function InterviewLinkPage({ params }: PageProps<"/interview/[token]">) {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-12">
      <Suspense fallback={<DocumentSkeleton />}>
        <PublicInterviewCard params={params} />
      </Suspense>
    </main>
  );
}
