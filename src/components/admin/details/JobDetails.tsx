import { DetailItem } from "@/components/admin/details/DetailItem";
import { DetailSection } from "@/components/admin/details/DetailSection";
import { DetailText } from "@/components/admin/details/DetailText";
import { EmptyValue } from "@/components/admin/details/EmptyValue";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { jobLists } from "@/config/careers";
import { employmentTypes, labelFor, workModes } from "@/config/options";
import { richTextToPlain } from "@/lib/rich-text";
import { plural } from "@/lib/text";
import { formatDate } from "@/lib/dates";
import { salaryLabel } from "@/lib/hiring";
import { truncate } from "@/lib/utils";
import type { JobDetailsProps } from "@/types/admin";

/** A job opening, read-only. The description is shown as a plain-text preview. */
export function JobDetails({ job }: JobDetailsProps) {
  return (
    <>
      <DetailSection title="Role">
        <DetailItem label="Title">{job.title}</DetailItem>
        <DetailItem label="Status">
          <StatusBadge status={job.isOpen ? "open" : "closed"} />
        </DetailItem>
        <DetailItem label="Department">{job.department}</DetailItem>
        <DetailItem label="Location">{job.location}</DetailItem>
        <DetailItem label="Employment type">{labelFor(employmentTypes, job.employmentType)}</DetailItem>
        <DetailItem label="Work mode">{labelFor(workModes, job.workMode)}</DetailItem>
        <DetailItem label="Pay">{salaryLabel(job)}</DetailItem>
        <DetailItem label="Closes">{job.closesAt ? formatDate(job.closesAt) : null}</DetailItem>
        <DetailItem label="Applications">{plural(job.applicationCount, "application")}</DetailItem>
        <DetailItem label="Slug">
          <span className="font-mono text-[13px]">{job.slug}</span>
        </DetailItem>
      </DetailSection>
      <DetailSection title="Description">
        <DetailItem label="Summary" wide>
          <DetailText text={job.summary} />
        </DetailItem>
        {jobLists.map((list) => (
          <DetailItem key={list.key} label={list.title} wide>
            {job[list.key].length ? (
              <ul className="list-disc space-y-1 pl-5 marker:text-ink-400">
                {job[list.key].map((item, index) => (
                  <li key={`${item}-${index}`}>{item}</li>
                ))}
              </ul>
            ) : (
              <EmptyValue />
            )}
          </DetailItem>
        ))}
        <DetailItem label="Full description preview" wide>
          <DetailText text={truncate(richTextToPlain(job.body), 360)} />
        </DetailItem>
      </DetailSection>
    </>
  );
}
