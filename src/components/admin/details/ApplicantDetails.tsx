import { Star } from "lucide-react";
import { StageChip } from "@/components/admin/ats/StageChip";
import { DetailItem } from "@/components/admin/details/DetailItem";
import { DetailLink } from "@/components/admin/details/DetailLink";
import { DetailSection } from "@/components/admin/details/DetailSection";
import { DetailText } from "@/components/admin/details/DetailText";
import { plural } from "@/lib/text";
import { externalHref } from "@/lib/url";
import type { ApplicantDetailsProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";

/** An application, read-only. Stage, rating, notes and the CV download live in the applicant drawer. */
export function ApplicantDetails({ application }: ApplicantDetailsProps) {
  return (
    <>
      <DetailSection title="Application">
        <DetailItem label="Applied for">{application.jobTitle}</DetailItem>
        <DetailItem label="Received"><LocalTime value={application.createdAt} /></DetailItem>
        <DetailItem label="Stage">
          <StageChip status={application.status} />
        </DetailItem>
        <DetailItem label="Rating">
          {application.rating ? (
            <span className="inline-flex items-center gap-1 font-medium text-sun-700">
              <Star className="size-3.5 fill-current" aria-hidden="true" />
              {application.rating} <span className="font-normal text-ink-500">/ 5</span>
            </span>
          ) : null}
        </DetailItem>
        {application.statusChangedAt ? (
          <DetailItem label="Stage last changed">
            <LocalTime value={application.statusChangedAt} />
            {application.statusChangedByName ? ` by ${application.statusChangedByName}` : ""}
          </DetailItem>
        ) : null}
        <DetailItem label="Team notes">{application.noteCount ? plural(application.noteCount, "note") : null}</DetailItem>
      </DetailSection>
      <DetailSection title="Applicant">
        <DetailItem label="Name">{application.name}</DetailItem>
        <DetailItem label="Email">
          <DetailLink href={`mailto:${application.email}`}>{application.email}</DetailLink>
        </DetailItem>
        <DetailItem label="Phone">
          {application.phone ? <DetailLink href={`tel:${application.phone.replace(/[^\d+]/g, "")}`}>{application.phone}</DetailLink> : null}
        </DetailItem>
        <DetailItem label="Portfolio">
          {application.portfolioUrl ? (
            <DetailLink href={externalHref(application.portfolioUrl)} external>
              {application.portfolioUrl}
            </DetailLink>
          ) : null}
        </DetailItem>
        <DetailItem label="CV file">{application.cvFilename}</DetailItem>
        <DetailItem label="Cover letter" wide>
          <DetailText text={application.coverLetter} />
        </DetailItem>
      </DetailSection>
    </>
  );
}
