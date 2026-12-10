import type { Metadata } from "next";
import { Suspense } from "react";
import { pageKeys } from "@/lib/page-builder";
import { PreviewDocument } from "./PreviewDocument";

export const metadata: Metadata = {
  title: "Preview",
  robots: { index: false, follow: false },
};

/** Every editable page, so the shell (nav, footer) prerenders; the page itself is loaded per request. */
export function generateStaticParams() {
  return pageKeys.map((key) => ({ key }));
}

/** The page as the editor's iframe shows it: admins only, never indexed, never cached. */
export default function PreviewPage({ params }: PageProps<"/preview/[key]">) {
  return (
    <Suspense>
      <PreviewDocument params={params} />
    </Suspense>
  );
}
