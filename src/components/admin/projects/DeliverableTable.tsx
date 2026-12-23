import { Download, Pencil } from "lucide-react";
import { deleteDeliverableAction, setDeliverableVisibleAction, updateDeliverableAction } from "@/app/admin/(shell)/projects/actions";
import { ActionTooltip, DataTable, DeleteAction, RecordCell, TableActions } from "@/components/admin/data-table";
import { FlagToggle } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { staffDeliverableLabels } from "@/config/projects";
import { deliverableStatusTones } from "@/config/portal";
import { projectTabHref } from "@/lib/projects";
import { tableActionClasses } from "@/lib/ui-classes";
import { formatDate } from "@/lib/dates";
import type { DeliverableTableProps } from "@/types/admin";
import { DeliverableFields } from "./DeliverableFields";
import { FormDialog } from "./FormDialog";

/** Deliverables, on a project's Files tab and across every project: status, version, the client's answer and the file. */
export function DeliverableTable({ deliverables, title, access, showProject, empty, filters, footer, serverPage }: DeliverableTableProps) {
  return (
    <DataTable
      caption={title}
      title={title}
      rows={deliverables}
      rowKey={(item) => item.id}
      searchText={(item) => `${item.title} ${item.projectName} ${item.clientName}`}
      serverPage={serverPage}
      filters={filters}
      empty={empty}
      footer={footer}
      columns={[
        {
          key: "deliverable",
          header: "Deliverable",
          sortValue: (item) => item.title,
          cell: (item) => (
            <div className="min-w-0">
              <RecordCell
                title={item.title}
                subtitle={showProject ? `${item.projectName} · ${item.clientName}` : (item.fileName ?? "No file yet")}
                href={showProject ? projectTabHref(item.projectId, "files") : undefined}
              />
              {item.status === "changes_requested" && item.clientNote ? (
                <p className="mt-1.5 max-w-md rounded-lg bg-warning-50 px-2.5 py-1.5 text-xs leading-5 text-warning-800">“{item.clientNote}”</p>
              ) : null}
            </div>
          ),
        },
        {
          key: "status",
          header: "Status",
          sortValue: (item) => item.status,
          cell: (item) => (
            <Badge tone={deliverableStatusTones[item.status]} dot>
              {staffDeliverableLabels[item.status]}
            </Badge>
          ),
        },
        {
          key: "version",
          header: "Version",
          align: "right",
          hideBelow: "md",
          cellClassName: "tabular-nums text-ink-600",
          sortValue: (item) => item.version,
          cell: (item) => `v${item.version}`,
        },
        {
          key: "due",
          header: "Due",
          hideBelow: "md",
          cellClassName: "whitespace-nowrap text-ink-600",
          sortValue: (item) => item.dueDate,
          cell: (item) => formatDate(item.dueDate),
        },
        {
          key: "visible",
          header: "In portal",
          hideBelow: "sm",
          sortValue: (item) => Number(item.clientVisible),
          cell: (item) =>
            access.publish ? (
              <FlagToggle checked={item.clientVisible} action={setDeliverableVisibleAction.bind(null, item.id)} label={`Show ${item.title} in the portal`} />
            ) : (
              <span className="text-ink-600">{item.clientVisible ? "Shown" : "Hidden"}</span>
            ),
        },
      ]}
      actions={(item) => (
        <TableActions label={item.title}>
          {item.fileName ? (
            <a href={`/admin/deliverables/${item.id}/download`} aria-label={`Download ${item.fileName}`} className={tableActionClasses()}>
              <Download aria-hidden="true" />
              <ActionTooltip label="Download" />
            </a>
          ) : null}
          {access.edit ? (
            <FormDialog
              action={updateDeliverableAction.bind(null, item.id)}
              title="Edit deliverable"
              description={showProject ? `${item.projectName} · ${item.clientName}` : undefined}
              submitLabel="Save deliverable"
              trigger={<Pencil aria-hidden="true" />}
              triggerLabel={`Edit ${item.title}`}
              triggerVariant="ghost"
              triggerSize="sm"
              size="lg"
            >
              <DeliverableFields projectId={item.projectId} deliverable={item} canPublish={access.publish} />
            </FormDialog>
          ) : null}
          {access.delete ? (
            <DeleteAction
              action={deleteDeliverableAction.bind(null, item.id)}
              label={item.title}
              title={`Delete “${item.title}”?`}
              body="Its file is deleted too, and it leaves the client portal."
            />
          ) : null}
        </TableActions>
      )}
    />
  );
}
