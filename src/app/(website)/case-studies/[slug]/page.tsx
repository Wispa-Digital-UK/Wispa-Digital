import type { Metadata } from "next";
import { Suspense } from "react";
import { CaseStudyArticle } from "@/components/case-studies/CaseStudyArticle";
import MotionKit from "@/components/MotionKit";
import { caseStudyPath } from "@/lib/content-paths";
import { redirectOrNotFound } from "@/lib/moved";
import { getPublishedCaseStudy, listPublishedCaseStudies } from "@/services/case-studies";

/** Published case studies prerender at build; new ones render on their first visit and are cached from then on.
    The route needs at least one param to build its shell, so with none yet it prerenders a slug that 404s. */
export async function generateStaticParams() {
  const items = await listPublishedCaseStudies();
  return items.length ? items.map((item) => ({ slug: item.slug })) : [{ slug: "first-case-study" }];
}

export async function generateMetadata({ params }: PageProps<"/case-studies/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const item = await getPublishedCaseStudy(slug);
  if (!item) return redirectOrNotFound(caseStudyPath(slug));
  const title = item.seoTitle || item.title;
  const description = item.seoDescription || item.summary;
  return {
    title,
    description,
    alternates: { canonical: caseStudyPath(item.slug) },
    openGraph: { type: "article", title, description, images: item.cover ? [{ url: item.cover.src, alt: item.cover.alt }] : undefined },
  };
}

/** The case study is read inside Suspense, so a slug that wasn't prerendered still gets the page shell straight away. */
export default function CaseStudyPage({ params }: PageProps<"/case-studies/[slug]">) {
  return (
    <main id="main">
      <Suspense fallback={<div className="min-h-screen" aria-hidden="true" />}>
        <CaseStudyArticle params={params} />
      </Suspense>
      <MotionKit />
    </main>
  );
}
