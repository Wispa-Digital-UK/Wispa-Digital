import { DetailImage } from "@/components/admin/details/DetailImage";
import { DetailItem } from "@/components/admin/details/DetailItem";
import { DetailSection } from "@/components/admin/details/DetailSection";
import { DetailTags } from "@/components/admin/details/DetailTags";
import { DetailText } from "@/components/admin/details/DetailText";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { labelFor, serviceIcons } from "@/config/options";
import type { ServiceDetailsProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";

/** A service, read-only. */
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
        <DetailItem label="Last updated"><LocalTime value={service.updatedAt} /></DetailItem>
        <DetailItem label="Cover image">
          <DetailImage src={service.cover?.src} />
        </DetailItem>
        <DetailItem label="Short description" wide>
          <DetailText text={service.shortDescription} />
        </DetailItem>
      </DetailSection>
      <DetailSection title="Page content">
        <DetailItem label="Headline" wide>
          <DetailText text={service.headline} />
        </DetailItem>
        <DetailItem label="Intro" wide>
          <DetailText text={service.intro} />
        </DetailItem>
        <DetailItem label="What's included" wide>
          <DetailTags items={service.items.map((item) => item.title)} />
        </DetailItem>
        <DetailItem label="Planned together" wide>
          <DetailTags items={service.related} />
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
