import { DetailItem } from "@/components/admin/details/DetailItem";
import { DetailLink } from "@/components/admin/details/DetailLink";
import { DetailSection } from "@/components/admin/details/DetailSection";
import { DetailText } from "@/components/admin/details/DetailText";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { enquiryStatusLabels } from "@/config/crm";
import { externalHref } from "@/lib/url";
import { formatDateTime } from "@/lib/utils";
import type { EnquiryDetailsProps } from "@/types/admin";

/** A contact-form enquiry, read-only: the full message and everything the sender told us. */
export function EnquiryDetails({ enquiry }: EnquiryDetailsProps) {
  return (
    <>
      <DetailSection title="Message">
        <DetailItem label="Looking for">{enquiry.serviceLabel ?? "Not specified"}</DetailItem>
        {enquiry.source === "quote" ? <DetailItem label="Budget">{enquiry.budget}</DetailItem> : null}
        {enquiry.startingPoint ? <DetailItem label="Starting point">{[enquiry.startingPoint, enquiry.engagement].filter(Boolean).join(" · ")}</DetailItem> : null}
        <DetailItem label="Status">
          <StatusBadge status={enquiry.status} label={enquiryStatusLabels[enquiry.status]} />
        </DetailItem>
        <DetailItem label="Message" wide>
          <DetailText text={enquiry.message} />
        </DetailItem>
      </DetailSection>
      <DetailSection title="Sender">
        <DetailItem label="Name">{enquiry.name}</DetailItem>
        <DetailItem label="Email">
          <DetailLink href={`mailto:${enquiry.email}`}>{enquiry.email}</DetailLink>
        </DetailItem>
        <DetailItem label="Company">{enquiry.company}</DetailItem>
        <DetailItem label="Website">
          {enquiry.website ? (
            <DetailLink href={externalHref(enquiry.website)} external>
              {enquiry.website}
            </DetailLink>
          ) : null}
        </DetailItem>
        <DetailItem label="Timing">{enquiry.timing}</DetailItem>
        <DetailItem label="Received">{formatDateTime(enquiry.createdAt)}</DetailItem>
        <DetailItem label="Phone">{enquiry.phone}</DetailItem>
        <DetailItem label="Assigned to">{enquiry.assignedToName ?? "Nobody"}</DetailItem>
        {enquiry.statusChangedAt ? (
          <DetailItem label="Status changed">
            {formatDateTime(enquiry.statusChangedAt)}
            {enquiry.statusChangedByName ? ` by ${enquiry.statusChangedByName}` : ""}
          </DetailItem>
        ) : null}
      </DetailSection>
    </>
  );
}
