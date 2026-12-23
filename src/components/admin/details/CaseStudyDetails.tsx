import { DetailImage } from "@/components/admin/details/DetailImage";
import { DetailItem } from "@/components/admin/details/DetailItem";
import { DetailLink } from "@/components/admin/details/DetailLink";
import { DetailSection } from "@/components/admin/details/DetailSection";
import { DetailTags } from "@/components/admin/details/DetailTags";
import { DetailText } from "@/components/admin/details/DetailText";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { caseVisuals, labelFor } from "@/config/options";
import { richTextToPlain } from "@/lib/rich-text";
import { plural } from "@/lib/text";
import { externalHref } from "@/lib/url";
import { truncate } from "@/lib/utils";
import type { CaseStudyDetailsProps } from "@/types/admin";
import type { RichTextDoc } from "@/types/content";
import { LocalTime } from "@/components/ui/LocalTime";

const preview = (doc: RichTextDoc) => truncate(richTextToPlain(doc), 280);

/** A case study, read-only. The story sections are shown as plain-text previews. */
export function CaseStudyDetails({ item }: CaseStudyDetailsProps) {
  return (
    <>
      <DetailSection title="Overview">
        <DetailItem label="Title">{item.title}</DetailItem>
        <DetailItem label="Client">{item.clientName}</DetailItem>
        <DetailItem label="Status">
          <span className="flex flex-wrap gap-1.5">
            <StatusBadge status={item.isPublished ? "published" : "hidden"} />
            {item.isFeatured ? <Badge tone="accent">Featured</Badge> : null}
          </span>
        </DetailItem>
        <DetailItem label="Engagement">{item.engagement}</DetailItem>
        <DetailItem label="Year">{item.year}</DetailItem>
        <DetailItem label="Slug">
          <span className="font-mono text-[13px]">{item.slug}</span>
        </DetailItem>
        <DetailItem label="Project website">
          {item.projectUrl ? (
            <DetailLink href={externalHref(item.projectUrl)} external>
              {item.projectUrl}
            </DetailLink>
          ) : null}
        </DetailItem>
        <DetailItem label="Last updated"><LocalTime value={item.updatedAt} /></DetailItem>
        <DetailItem label="Cover image">
          <DetailImage src={item.cover?.src} />
        </DetailItem>
        <DetailItem label="Animated visual">{item.art ? labelFor(caseVisuals, item.art) : null}</DetailItem>
        <DetailItem label="Tags" wide>
          <DetailTags items={item.tags} />
        </DetailItem>
        <DetailItem label="Summary" wide>
          <DetailText text={item.summary} />
        </DetailItem>
        <DetailItem label="Scope of work" wide>
          <DetailTags items={item.scope} />
        </DetailItem>
      </DetailSection>
      <DetailSection title="Results">
        <DetailItem label="Metrics" wide>
          {item.metrics.length ? (
            <ul className="grid gap-2 sm:grid-cols-3">
              {item.metrics.map((metric, index) => (
                <li key={`${metric.label}-${index}`} className="rounded-xl bg-ink-50 px-3 py-2.5 ring-1 ring-line ring-inset">
                  <p className="font-display text-lg leading-6 font-semibold text-ink-950">{metric.value}</p>
                  <p className="text-xs text-ink-500">{metric.label}</p>
                </li>
              ))}
            </ul>
          ) : null}
        </DetailItem>
        <DetailItem label="Gallery">{item.gallery.length ? plural(item.gallery.length, "image") : null}</DetailItem>
      </DetailSection>
      <DetailSection title="Story">
        <DetailItem label="Challenge" wide>
          <DetailText text={preview(item.challenge)} />
        </DetailItem>
        <DetailItem label="Solution" wide>
          <DetailText text={preview(item.solution)} />
        </DetailItem>
        <DetailItem label="Results" wide>
          <DetailText text={preview(item.results)} />
        </DetailItem>
      </DetailSection>
      <DetailSection title="Search engines">
        <DetailItem label="SEO title" wide>
          {item.seoTitle}
        </DetailItem>
        <DetailItem label="SEO description" wide>
          {item.seoDescription}
        </DetailItem>
      </DetailSection>
    </>
  );
}
