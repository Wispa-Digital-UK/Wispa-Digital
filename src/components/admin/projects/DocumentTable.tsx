import { Download } from "lucide-react";
import { deleteDocumentAction, setDocumentVisibleAction } from "@/app/admin/(shell)/projects/actions";
import { ActionTooltip, DataTable, DeleteAction, RecordCell, TableActions } from "@/components/admin/data-table";
import { FlagToggle } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { documentCategoryLabels } from "@/config/portal";
import { tableActionClasses } from "@/lib/ui-classes";
import { formatBytes } from "@/lib/utils";
import type { DocumentTableProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";

/**
 * Files on a project: contracts, briefs, designs and reports the team uploaded, each shown in the portal or kept to the
 * team, and files the client shared from their portal, which they always see.
 */
export function DocumentTable({ documents, canEdit }: DocumentTableProps) {
  return (
    <DataTable
      caption="Documents"
      title="Documents"
      rows={documents}
      rowKey={(document) => document.id}
      searchText={(document) => `${document.title} ${document.filename}`}
      empty={<p className="px-5 py-8 text-center text-sm text-ink-500">No documents yet. Upload contracts, briefs and reports here.</p>}
      columns={[
        {
          key: "document",
          header: "Document",
          sortValue: (document) => document.title,
          cell: (document) => <RecordCell title={document.title} subtitle={`${document.filename} · ${formatBytes(document.sizeBytes)}`} />,
        },
        {
          key: "category",
          header: "Category",
          hideBelow: "md",
          cellClassName: "text-ink-600",
          sortValue: (document) => document.category,
          cell: (document) => documentCategoryLabels[document.category],
        },
        {
          key: "added",
          header: "Added",
          hideBelow: "md",
          cellClassName: "whitespace-nowrap text-ink-600",
          sortValue: (document) => document.createdAt,
          cell: (document) => (
            <>
              <LocalTime value={document.createdAt} format="date" />
              {document.uploadedByName ? ` · ${document.uploadedByName}` : ""}
            </>
          ),
        },
        {
          key: "visible",
          header: "In portal",
          sortValue: (document) => Number(document.clientVisible),
          cell: (document) =>
            document.fromClient ? (
              <Badge tone="accent">From client</Badge>
            ) : canEdit ? (
              <FlagToggle checked={document.clientVisible} action={setDocumentVisibleAction.bind(null, document.id)} label={`Show ${document.title} in the portal`} />
            ) : (
              <span className="text-ink-600">{document.clientVisible ? "Shown" : "Hidden"}</span>
            ),
        },
      ]}
      actions={(document) => (
        <TableActions label={document.title}>
          <a href={`/admin/documents/${document.id}/download`} aria-label={`Download ${document.filename}`} className={tableActionClasses()}>
            <Download aria-hidden="true" />
            <ActionTooltip label="Download" />
          </a>
          {canEdit ? (
            <DeleteAction
              action={deleteDocumentAction.bind(null, document.id)}
              label={document.title}
              title={`Delete “${document.title}”?`}
              body="The file is deleted and leaves the client portal."
            />
          ) : null}
        </TableActions>
      )}
    />
  );
}
