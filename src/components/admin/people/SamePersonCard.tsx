import Link from "next/link";
import { separateAction } from "@/app/admin/(shell)/hiring/duplicates/actions";
import { StageChip } from "@/components/admin/ats/StageChip";
import { CvDownloadButton } from "@/components/admin/hiring/CvDownloadButton";
import { ActionButton } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LocalTime } from "@/components/ui/LocalTime";
import { applicantHref, hiringPaths } from "@/lib/hiring-links";
import type { SamePersonCardProps } from "@/types/people";

/** Every CV this person sent for the job, their other applications, and whether someone else might be them. Empty when there is only this one. */
export function SamePersonCard({ person, canEdit }: SamePersonCardProps) {
  const files = person.files.length > 1 ? person.files : [];
  if (!files.length && !person.others.length && !person.toAsk) return null;
  return (
    <Card>
      <CardHeader title="Same person" />
      <CardBody className="grid gap-5">
        {person.toAsk ? (
          <p className="rounded-xl bg-warning-50 px-3.5 py-3 text-[13px] text-ink-800 ring-1 ring-warning-500/25 ring-inset">
            Someone else might be the same person.{" "}
            <Link href={hiringPaths.duplicates} className="font-medium text-accent-700 hover:underline">
              Have a look
            </Link>
          </p>
        ) : null}
        {files.length ? (
          <div className="grid gap-2">
            <h3 className="text-[13px] font-medium text-ink-800">CVs for this job</h3>
            <ul className="grid gap-2">
              {files.map((file) => (
                <li key={file.applicationId} className="grid gap-2 rounded-xl p-3 text-[13px] ring-1 ring-line ring-inset">
                  <span className="font-medium break-all text-ink-950">{file.filename ?? "CV"}</span>
                  <span className="flex flex-wrap items-center gap-2">
                    <CvDownloadButton applicationId={file.applicationId} filename={file.filename} />
                    {file.used ? <Badge tone="success">Score is from this one</Badge> : null}
                  </span>
                  <span className="flex flex-wrap items-center justify-between gap-2 text-ink-500">
                    <span>
                      <LocalTime value={file.createdAt} format="date" /> · {file.total === null ? "No score" : `Score ${file.total}`}
                    </span>
                    {file.joined && canEdit ? (
                      <ActionButton
                        action={separateAction.bind(null, file.applicationId)}
                        variant="ghost"
                        confirm={{ title: "Take them apart?", body: "This CV becomes an application of its own again, with its own score and stage.", confirmLabel: "Take apart", tone: "primary" }}
                      >
                        Not the same person
                      </ActionButton>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {person.others.length ? (
          <div className="grid gap-2">
            <h3 className="text-[13px] font-medium text-ink-800">Other applications</h3>
            <ul className="grid gap-2">
              {person.others.map((other) => (
                <li key={other.id} className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <Link href={applicantHref(other.id)} className="font-medium text-accent-700 hover:underline">
                    {other.jobTitle}
                  </Link>
                  <span className="flex flex-wrap items-center gap-1.5">
                    {other.archived ? <Badge tone="neutral">Archived</Badge> : null}
                    <StageChip status={other.status} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
