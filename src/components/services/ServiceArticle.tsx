import { DetailCover } from "@/components/detail/DetailCover";
import { DetailHeader } from "@/components/detail/DetailHeader";
import { ButtonLink } from "@/components/site/ButtonLink";
import { RichText } from "@/components/site/RichText";
import { TextLink } from "@/components/site/TextLink";
import { servicePath } from "@/lib/content-paths";
import { redirectOrNotFound } from "@/lib/moved";
import { getPublishedService } from "@/services/service-catalog";
import type { SlugArticleProps } from "@/types/site";

/** One service: what it is, the full write-up, and what a client gets from it. */
export async function ServiceArticle({ params }: SlugArticleProps) {
  const { slug } = await params;
  const service = await getPublishedService(slug);
  if (!service) return redirectOrNotFound(servicePath(slug));

  return (
    <article aria-labelledby="service-title">
      <DetailHeader
        parent={{ href: "/services", label: "Services" }}
        title={service.title}
        titleId="service-title"
        lead={service.shortDescription}
        meta={<p className="animate-lift text-xs leading-none font-semibold tracking-[0.18em] text-accent uppercase">Service</p>}
      />
      {service.cover ? <DetailCover image={service.cover} /> : null}
      <div className="wrap grid max-w-[1120px] gap-x-16 gap-y-12 pt-[clamp(28px,3.5vw,48px)] pb-[clamp(80px,9vw,140px)] lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 max-w-[720px]">
          <RichText doc={service.body} />
          <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
            <TextLink href="/services" label="All services" arrow="w" />
            <TextLink href="/case-studies" label="See our work" />
          </div>
        </div>
        <aside className="lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-panel border border-line bg-canvas-2 p-[clamp(22px,2.4vw,32px)]">
            {service.deliverables.length ? (
              <>
                <h2 className="text-xs leading-none font-semibold tracking-[0.18em] text-muted uppercase">What you get</h2>
                <ul className="mt-6 space-y-3.5">
                  {service.deliverables.map((item) => (
                    <li key={item} className="flex gap-3 text-[15px] leading-snug text-fg-2">
                      <span aria-hidden="true" className="mt-[7px] size-1.5 shrink-0 rounded-full bg-accent" />
                      {item}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="type-lead">Tell us what you&apos;re building.</p>
            )}
            <ButtonLink href="/contact" label="Start a project" size="sm" className="mt-8" />
          </div>
        </aside>
      </div>
    </article>
  );
}
