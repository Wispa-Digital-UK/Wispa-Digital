import { DetailImage } from "@/components/admin/details/DetailImage";
import { DetailItem } from "@/components/admin/details/DetailItem";
import { DetailSection } from "@/components/admin/details/DetailSection";
import { DetailTags } from "@/components/admin/details/DetailTags";
import { DetailText } from "@/components/admin/details/DetailText";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { labelFor, serviceIcons } from "@/config/options";
import { richTextToPlain } from "@/lib/rich-text";
import { formatDateTime, truncate } from "@/lib/utils";
import type { ServiceDetailsProps } from "@/types/admin";

/** A service, read-only. The body is shown as a plain-text preview; the editor has the full content. */
export function ServiceDetails({ service }: ServiceDetailsProps) {
  return (
    <>
      <DetailSection title="Overview">
        <DetailItem label="Title">{service.title}</DetailItem>
        <DetailItem label="URL">
          <span className="font-mono text-[13px]">/services/{service.slug}</span>
        </DetailItem>
        <DetailItem label="Status">
          <StatusBadge status={service.isPublished ? "published" : "hidden"} />
        </DetailItem>
        <DetailItem label="Icon">{labelFor(serviceIcons, service.icon)}</DetailItem>
        <DetailItem label="Last updated">{formatDateTime(service.updatedAt)}</DetailItem>
        <DetailItem label="Cover image">
          <DetailImage src={service.cover?.src} />
        </DetailItem>
        <DetailItem label="Short description" wide>
          <DetailText text={service.shortDescription} />
        </DetailItem>
      </DetailSection>
      <DetailSection title="Content">
        <DetailItem label="Deliverables" wide>
          <DetailTags items={service.deliverables} />
        </DetailItem>
        <DetailItem label="Body preview" wide>
          <DetailText text={truncate(richTextToPlain(service.body), 360)} />
        </DetailItem>
      </DetailSection>
      <DetailSection title="Search engines">
        <DetailItem label="SEO title" wide>
          {service.seoTitle}
        </DetailItem>
        <DetailItem label="SEO description" wide>
          {service.seoDescription}
        </DetailItem>
      </DetailSection>
    </>
  );
}
