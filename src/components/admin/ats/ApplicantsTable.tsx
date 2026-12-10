import { FileText, MessageSquareText, Star } from "lucide-react";
import { deleteApplicationAction } from "@/app/admin/(shell)/applications/actions";
import { DataTable, DeleteAction, EditAction, RecordCell, TableActions, ViewAction } from "@/components/admin/data-table";
import { ApplicantDetails } from "@/components/admin/details";
import { initials } from "@/lib/text";
import { formatShortDate } from "@/lib/utils";
import type { ApplicantsTableProps } from "@/types/admin";

/** Applicants in one stage as table rows. The name and Manage open the applicant's drawer; View shows a read-only summary. */
export function ApplicantsTable({ applications, openHref, title, serverPage, footer, empty }: ApplicantsTableProps) {
  return (
    <DataTable
      caption="Applicants"
      title={title}
      rows={applications}
      rowKey={(application) => application.id}
      searchText={(application) => `${application.name} ${application.email} ${application.phone ?? ""} ${application.jobTitle}`}
      serverPage={serverPage}
      footer={footer}
      empty={empty}
      columns={[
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
          cell: (application) => application.jobTitle,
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
              {application.cvPath ? <FileText className="size-3.5" aria-label="CV attached" role="img" /> : null}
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
      ]}
      actions={(application) => (
        <TableActions label={application.name}>
          <ViewAction
            label={application.name}
            title={application.name}
            description={`Applied for ${application.jobTitle}`}
            editHref={openHref[application.id]}
            editLabel="Manage applicant"
            editScroll={false}
          >
            <ApplicantDetails application={application} />
          </ViewAction>
          <EditAction href={openHref[application.id]} label={application.name} tooltip="Manage" scroll={false} />
          <DeleteAction
            action={deleteApplicationAction.bind(null, application.id)}
            label={`${application.name}'s application`}
            title={`Delete ${application.name}'s application?`}
            body="The application, its notes and the CV will be permanently deleted."
          />
        </TableActions>
      )}
    />
  );
}
