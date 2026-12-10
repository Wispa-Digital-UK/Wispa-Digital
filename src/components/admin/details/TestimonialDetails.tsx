import { DetailImage } from "@/components/admin/details/DetailImage";
import { DetailItem } from "@/components/admin/details/DetailItem";
import { DetailSection } from "@/components/admin/details/DetailSection";
import { StatusBadge } from "@/components/admin/StatusBadge";
import type { TestimonialDetailsProps } from "@/types/admin";

/** A testimonial, read-only: the full quote and who said it. */
export function TestimonialDetails({ item, caseStudy }: TestimonialDetailsProps) {
  return (
    <>
      <DetailSection title="Quote">
        <DetailItem label="Quote" wide>
          <blockquote className="rounded-r-xl border-l-2 border-accent-500 bg-ink-50 px-4 py-3 text-[15px] leading-7 text-ink-800 italic">
            “{item.quote}”
          </blockquote>
        </DetailItem>
        <DetailItem label="Status">
          <StatusBadge status={item.isPublished ? "published" : "hidden"} />
        </DetailItem>
        <DetailItem label="Linked case study">{caseStudy}</DetailItem>
      </DetailSection>
      <DetailSection title="Author">
        <DetailItem label="Name">{item.authorName}</DetailItem>
        <DetailItem label="Role">{item.authorRole}</DetailItem>
        <DetailItem label="Company">{item.company}</DetailItem>
        <DetailItem label="Photo">
          <DetailImage src={item.avatar?.src} shape="circle" />
        </DetailItem>
      </DetailSection>
    </>
  );
}
