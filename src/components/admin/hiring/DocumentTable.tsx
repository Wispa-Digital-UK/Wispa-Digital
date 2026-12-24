import { FileText, Lock } from "lucide-react";
import { deleteDocumentAction, moveDocumentAction } from "@/app/admin/(shell)/hiring/documents/actions";
import { DataTable, DeleteAction, TableActions } from "@/components/admin/data-table";
import { DocumentDetailsDialog } from "@/components/admin/hiring/DocumentDetailsDialog";
import { DocumentLinkButton } from "@/components/admin/hiring/DocumentLinkButton";
import { MoveDialog } from "@/components/admin/hiring/MoveDialog";
import { ReplaceDocumentDialog } from "@/components/admin/hiring/ReplaceDocumentDialog";
import { Badge } from "@/components/ui/Badge";
import { LocalTime } from "@/components/ui/LocalTime";
import { documentVisibilities, PREVIEWABLE_TYPES } from "@/config/hiring";
import { formatBytes } from "@/lib/utils";
import type { DocumentTableProps } from "@/types/hiring";

/** Files as table rows: name, tags, who they belong to, size and when; open, download, edit, move, replace, delete. */
export function DocumentTable({ documents, access, folders, applicants, jobs, showFolder, title, empty }: DocumentTableProps) {
  return (
    <DataTable
      caption="Files"
      title={title}
      rows={documents}
      rowKey={(document) => document.id}
      empty={empty}
      numbered={false}
      columns={[
        {
          key: "file",
          header: "File",
          sortValue: (document) => document.filename,
          cell: (document) => (
            <span className="flex min-w-0 items-center gap-3">
              <FileText className="size-5 shrink-0 text-ink-400" aria-hidden="true" />
              <span className="grid min-w-0 gap-0.5">
                <span className="truncate text-sm font-medium text-ink-900">{document.filename}</span>
                <span className="truncate text-xs text-ink-500">
                  {showFolder && document.folderName ? `${document.folderName} · ` : ""}
                  {formatBytes(document.sizeBytes)}
                </span>
              </span>
            </span>
          ),
        },
        {
          key: "tags",
          header: "Tags",
          hideBelow: "lg",
          cell: (document) =>
            document.tags.length ? (
              <span className="flex flex-wrap gap-1">
                {document.tags.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </span>
            ) : (
              <span className="text-ink-400">—</span>
            ),
        },
        {
          key: "for",
          header: "For",
          hideBelow: "md",
          cellClassName: "max-w-48 text-sm text-ink-600",
          cell: (document) => <span className="line-clamp-2">{[document.candidateName, document.jobTitle].filter(Boolean).join(" · ") || "—"}</span>,
        },
        {
          key: "updated",
          header: "Updated",
          hideBelow: "sm",
          cellClassName: "whitespace-nowrap text-ink-500",
          sortValue: (document) => document.updatedAt,
          cell: (document) => (
            <span className="grid gap-0.5 text-xs">
              <LocalTime value={document.updatedAt} format="date" />
              {document.uploadedByName ? <span>{document.uploadedByName}</span> : null}
            </span>
          ),
        },
        {
          key: "access",
          header: "Access",
          hideBelow: "lg",
          cell: (document) =>
            document.visibility === "hr_only" ? (
              <span className="text-xs text-ink-500">HR</span>
            ) : (
              <Badge tone="warning">
                <Lock className="size-3" aria-hidden="true" /> {documentVisibilities[document.visibility].label}
              </Badge>
            ),
        },
      ]}
      actions={(document) => (
        <TableActions label={document.filename}>
          {PREVIEWABLE_TYPES.includes(document.mimeType) ? <DocumentLinkButton documentId={document.id} filename={document.filename} mode="preview" /> : null}
          <DocumentLinkButton documentId={document.id} filename={document.filename} mode="download" />
          {access.edit ? <DocumentDetailsDialog document={document} isAdmin={access.admin} applicants={applicants} jobs={jobs} /> : null}
          {access.edit ? <MoveDialog action={moveDocumentAction.bind(null, document.id)} name={document.filename} folders={folders} currentFolderId={document.folderId} /> : null}
          {access.edit ? <ReplaceDocumentDialog document={document} /> : null}
          {access.delete ? (
            <DeleteAction
              action={deleteDocumentAction.bind(null, document.id)}
              label={document.filename}
              title={`Delete “${document.filename}”?`}
              body="The file is permanently deleted from storage."
            />
          ) : null}
        </TableActions>
      )}
    />
  );
}
