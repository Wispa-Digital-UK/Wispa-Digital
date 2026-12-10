import { DetailImage } from "@/components/admin/details/DetailImage";
import { DetailItem } from "@/components/admin/details/DetailItem";
import { DetailSection } from "@/components/admin/details/DetailSection";
import { DetailText } from "@/components/admin/details/DetailText";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { labelFor, technologyCategories } from "@/config/options";
import type { TechnologyDetailsProps } from "@/types/admin";

/** A technology, read-only. */
export function TechnologyDetails({ item }: TechnologyDetailsProps) {
  return (
    <DetailSection title="Overview">
      <DetailItem label="Name">{item.name}</DetailItem>
      <DetailItem label="Category">{labelFor(technologyCategories, item.category)}</DetailItem>
      <DetailItem label="Status">
        <StatusBadge status={item.isPublished ? "published" : "hidden"} />
      </DetailItem>
      <DetailItem label="Logo">
        <DetailImage src={item.logo?.src} />
      </DetailItem>
      <DetailItem label="Description" wide>
        <DetailText text={item.description} />
      </DetailItem>
    </DetailSection>
  );
}
