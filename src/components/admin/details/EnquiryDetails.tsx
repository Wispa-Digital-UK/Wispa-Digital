import { DetailItem } from "@/components/admin/details/DetailItem";
import { DetailLink } from "@/components/admin/details/DetailLink";
import { DetailSection } from "@/components/admin/details/DetailSection";
import { DetailText } from "@/components/admin/details/DetailText";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { externalHref } from "@/lib/url";
import { formatDateTime } from "@/lib/utils";
import type { EnquiryDetailsProps } from "@/types/admin";

/** A contact-form enquiry, read-only: the full message and everything the sender told us. */
export function EnquiryDetails({ enquiry }: EnquiryDetailsProps) {
  const handled = enquiry.status === "handled";
  return (
    <>
      <DetailSection title="Message">
        <DetailItem label="Looking for">{enquiry.serviceLabel ?? "Not specified"}</DetailItem>
        <DetailItem label="Status">
          <StatusBadge status={enquiry.status} />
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
        {handled ? (
          <DetailItem label="Handled">
            {formatDateTime(enquiry.handledAt)}
            {enquiry.handledByName ? ` by ${enquiry.handledByName}` : ""}
          </DetailItem>
        ) : null}
      </DetailSection>
    </>
  );
}
