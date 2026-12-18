import type { Metadata } from "next";
import { Suspense } from "react";
import { DocumentSkeleton } from "@/components/billing/DocumentSkeleton";
import { PublicInvoice } from "@/components/billing/PublicInvoice";

export const metadata: Metadata = { title: "Invoice" };

export default function InvoiceLinkPage({ params }: PageProps<"/invoice/[token]">) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 print:max-w-none print:p-0">
      <Suspense fallback={<DocumentSkeleton />}>
        <PublicInvoice params={params} />
      </Suspense>
    </main>
  );
}
