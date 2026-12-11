import { CaseStudyChapter } from "@/components/case-studies/CaseStudyChapter";
import { CaseStudyGallery } from "@/components/case-studies/CaseStudyGallery";
import { CaseStudyMetrics } from "@/components/case-studies/CaseStudyMetrics";
import { DetailCover } from "@/components/detail/DetailCover";
import { DetailHeader } from "@/components/detail/DetailHeader";
import { ButtonLink } from "@/components/site/ButtonLink";
import { TagPills } from "@/components/site/TagPills";
import { TextLink } from "@/components/site/TextLink";
import { caseStudyPath } from "@/lib/content-paths";
import { redirectOrNotFound } from "@/lib/moved";
import { richTextToPlain } from "@/lib/rich-text";
import { getPublishedCaseStudy } from "@/services/case-studies";
import type { SlugArticleProps } from "@/types/site";

/** One case study: client and year, the summary, its numbers, then challenge, solution and results. */
export async function CaseStudyArticle({ params }: SlugArticleProps) {
  const { slug } = await params;
  const item = await getPublishedCaseStudy(slug);
  if (!item) return redirectOrNotFound(caseStudyPath(slug));

  const chapters = [
    { title: "The challenge", doc: item.challenge },
    { title: "What we did", doc: item.solution },
    { title: "The results", doc: item.results },
  ].filter((chapter) => richTextToPlain(chapter.doc).trim());

  return (
    <article aria-labelledby="case-title">
      <DetailHeader
        parent={{ href: "/case-studies", label: "Case studies" }}
        title={item.title}
        titleId="case-title"
        lead={item.summary}
        meta={
          <p className="animate-lift text-xs leading-none font-semibold tracking-[0.18em] text-muted uppercase">
            <span className="text-accent">{item.clientName}</span>
            {item.year ? ` · ${item.year}` : null}
          </p>
        }
      >
        {item.tags.length || item.projectUrl ? (
          <div className="mt-8 flex animate-lift flex-wrap items-center justify-between gap-6 border-t border-line pt-6">
            <TagPills tags={item.tags} />
            {item.projectUrl ? (
              <ButtonLink href={item.projectUrl} label="Visit the live site" variant="ghost" size="sm" target="_blank" rel="noreferrer" magnetic={false} />
            ) : null}
          </div>
        ) : null}
      </DetailHeader>
      {item.cover ? <DetailCover image={item.cover} /> : null}
      {item.metrics.length ? <CaseStudyMetrics metrics={item.metrics} /> : null}
      {chapters.length ? (
        <div className="wrap max-w-[1120px] pt-[clamp(28px,3.5vw,48px)]">
          {chapters.map((chapter, index) => (
            <CaseStudyChapter key={chapter.title} n={String(index + 1).padStart(2, "0")} title={chapter.title} doc={chapter.doc} />
          ))}
        </div>
      ) : null}
      {item.gallery.length ? <CaseStudyGallery images={item.gallery} /> : null}
      <div className="wrap max-w-[1120px] pb-[clamp(80px,9vw,140px)]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
          <TextLink href="/case-studies" label="All case studies" arrow="w" />
          <TextLink href="/contact" label="Start a project" />
        </div>
      </div>
    </article>
  );
}
