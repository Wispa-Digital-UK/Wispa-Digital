import { Archive, ArchiveRestore, MessageSquareText, Star, UserRound } from "lucide-react";
import { archiveApplicantsAction, restoreApplicantsAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { DataTable, EditAction, LinkAction, RecordCell, RunAction, TableActions, ViewAction } from "@/components/admin/data-table";
import { ApplicantDetails } from "@/components/admin/details";
import { StageChip } from "@/components/admin/ats/StageChip";
import { BulkCheckbox } from "@/components/admin/hiring/BulkCheckbox";
import { DepartmentChip } from "@/components/admin/hiring/DepartmentChip";
import { ViewCvButton } from "@/components/admin/hiring/ViewCvButton";
import { SuggestionBadge } from "@/components/admin/scoring/SuggestionBadge";
import { Badge } from "@/components/ui/Badge";
import { stageNote } from "@/lib/ats";
import { applicantHref } from "@/lib/hiring-links";
import { initials } from "@/lib/text";
import { formatShortDate } from "@/lib/dates";
import type { ApplicantsTableProps, DataTableColumn } from "@/types/admin";
import type { Application } from "@/types/models/inbox";

/**
 * Applicants as table rows. The name and Manage open the applicant's drawer, Profile their full page; View shows a
 * read-only summary. With `selectable`, each row has a box for the bulk bar.
 */
export function ApplicantsTable({ applications, openHref, matchSort, title, serverPage, footer, empty, selectable = false, canArchive }: ApplicantsTableProps) {
  const columns: DataTableColumn<Application>[] = [
    {
      key: "applicant",
      header: "Applicant",
      sortValue: (application) => application.name,
      cell: (application) => (
        <RecordCell
          title={application.name}
          href={openHref[application.id]}
          scroll={false}
          subtitle={application.email}
          fallback={initials(application.name)}
          shape="circle"
          emphasis={application.status === "new"}
        />
      ),
    },
    {
      key: "role",
      header: "Role",
      hideBelow: "md",
      cellClassName: "text-ink-700",
      sortValue: (application) => application.jobTitle,
      cell: (application) => (
        <span className="grid gap-1">
          <span>{application.jobTitle}</span>
          {application.departmentName ? <DepartmentChip name={application.departmentName} color={application.departmentColor ?? "slate"} /> : null}
        </span>
      ),
    },
    {
      key: "stage",
      header: "Stage",
      hideBelow: "sm",
      sortValue: (application) => application.status,
      cell: (application) => {
        const note = stageNote(application);
        return (
          <span className="grid justify-items-start gap-1">
            <StageChip status={application.status} />
            {application.archivedAt ? <Badge tone="neutral">Archived</Badge> : null}
            {note ? <span className="text-xs text-ink-500">{note}</span> : null}
          </span>
        );
      },
    },
    {
      key: "match",
      header: "Score",
      hideBelow: "md",
      cellClassName: "whitespace-nowrap",
      serverSort: matchSort,
      cell: ({ score, checking, suggestion, oldScoring }) => (
        <span className="grid justify-items-start gap-1">
          {score === null ? (
            suggestion ? null : <span className="text-xs text-ink-500">{checking ? "Waiting" : "Not checked"}</span>
          ) : (
            <span className="font-semibold text-ink-950 tabular-nums">
              {score}
              {oldScoring ? "%" : <span className="sr-only"> of 100</span>}
            </span>
          )}
          <SuggestionBadge suggestion={suggestion} />
          {oldScoring && !suggestion ? <span className="text-xs text-ink-500">Old scoring</span> : null}
        </span>
      ),
    },
    {
      key: "review",
      header: "Review",
      hideBelow: "lg",
      sortValue: (application) => application.rating,
      cell: (application) => (
        <span className="flex items-center gap-3 text-xs text-ink-500">
          {application.rating ? (
            <span className="inline-flex items-center gap-0.5 font-medium text-sun-700">
              <Star className="size-3 fill-current" aria-hidden="true" /> {application.rating}
              <span className="sr-only">out of 5</span>
            </span>
          ) : null}
          {application.noteCount ? (
            <span className="inline-flex items-center gap-1">
              <MessageSquareText className="size-3" aria-hidden="true" /> {application.noteCount}
              <span className="sr-only">notes</span>
            </span>
          ) : null}
          {application.cvPath ? <ViewCvButton applicationId={application.id} name={application.name} filename={application.cvFilename} compact /> : null}
          {!application.rating && !application.noteCount && !application.cvPath ? <span className="text-ink-400">—</span> : null}
        </span>
      ),
    },
    {
      key: "received",
      header: "Received",
      cellClassName: "whitespace-nowrap text-ink-500",
      sortValue: (application) => application.createdAt,
      cell: (application) => formatShortDate(application.createdAt),
    },
  ];
  if (selectable) {
    columns.unshift({
      key: "select",
      header: <span className="sr-only">Select</span>,
      className: "w-10",
      cell: (application) => <BulkCheckbox group="applicants" id={application.id} label={application.name} />,
    });
  }

  return (
    <DataTable
      caption="Applicants"
      title={title}
      rows={applications}
      rowKey={(application) => application.id}
      serverPage={serverPage}
      footer={footer}
      empty={empty}
      numbered={!selectable}
      columns={columns}
      actions={(application) => (
        <TableActions label={application.name}>
          <ViewAction
            label={application.name}
            title={application.name}
            description={`Applied for ${application.jobTitle}`}
            editHref={applicantHref(application.id)}
            editLabel="Open profile"
          >
            <ApplicantDetails application={application} />
          </ViewAction>
          <EditAction href={openHref[application.id]} label={application.name} tooltip="Manage" scroll={false} />
          <LinkAction href={applicantHref(application.id)} label={`${application.name}'s profile`} tooltip="Profile">
            <UserRound aria-hidden="true" />
          </LinkAction>
          {canArchive ? (
            application.archivedAt ? (
              <RunAction action={restoreApplicantsAction.bind(null, [application.id])} label={`Restore ${application.name}`} tooltip="Restore">
                <ArchiveRestore aria-hidden="true" />
              </RunAction>
            ) : (
              <RunAction action={archiveApplicantsAction.bind(null, [application.id])} label={`Archive ${application.name}`} tooltip="Archive">
                <Archive aria-hidden="true" />
              </RunAction>
            )
          ) : null}
        </TableActions>
      )}
    />
  );
}
