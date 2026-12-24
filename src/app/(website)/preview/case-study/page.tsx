import type { Metadata } from "next";
import { Suspense } from "react";
import { PreviewCaseStudy } from "./PreviewCaseStudy";

export const metadata: Metadata = {
  title: "Preview",
  robots: { index: false, follow: false },
};

/**
 * A case study as its customizer's iframe shows it: admins only, never indexed, never cached. The id is a query
 * parameter so the path is known at build time and the shell (nav, footer) prerenders.
 */
export default function PreviewCaseStudyPage({ searchParams }: PageProps<"/preview/case-study">) {
  return (
    <Suspense>
      <PreviewCaseStudy searchParams={searchParams} />
    </Suspense>
  );
}
