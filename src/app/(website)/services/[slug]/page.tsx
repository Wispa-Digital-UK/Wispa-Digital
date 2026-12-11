import type { Metadata } from "next";
import { Suspense } from "react";
import MotionKit from "@/components/MotionKit";
import { ServiceArticle } from "@/components/services/ServiceArticle";
import { servicePath } from "@/lib/content-paths";
import { redirectOrNotFound } from "@/lib/moved";
import { getPublishedService, listPublishedServices } from "@/services/service-catalog";

/** Published services prerender at build; new ones render on their first visit and are cached from then on.
    The route needs at least one param to build its shell, so with none yet it prerenders a slug that 404s. */
export async function generateStaticParams() {
  const services = await listPublishedServices();
  return services.length ? services.map((service) => ({ slug: service.slug })) : [{ slug: "first-service" }];
}

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const service = await getPublishedService(slug);
  if (!service) return redirectOrNotFound(servicePath(slug));
  const title = service.seoTitle || service.title;
  const description = service.seoDescription || service.shortDescription;
  return {
    title,
    description,
    alternates: { canonical: servicePath(service.slug) },
    openGraph: { title, description, images: service.cover ? [{ url: service.cover.src, alt: service.cover.alt }] : undefined },
  };
}

/** The service is read inside Suspense, so a slug that wasn't prerendered still gets the page shell straight away. */
export default function ServicePage({ params }: PageProps<"/services/[slug]">) {
  return (
    <main id="main">
      <Suspense fallback={<div className="min-h-screen" aria-hidden="true" />}>
        <ServiceArticle params={params} />
      </Suspense>
      <MotionKit />
    </main>
  );
}
