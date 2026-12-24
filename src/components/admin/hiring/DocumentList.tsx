import { FileText } from "lucide-react";
import { DocumentLinkButton } from "@/components/admin/hiring/DocumentLinkButton";
import { Badge } from "@/components/ui/Badge";
import { LocalTime } from "@/components/ui/LocalTime";
import { documentVisibilities, PREVIEWABLE_TYPES } from "@/config/hiring";
import { formatBytes } from "@/lib/utils";
import type { DocumentListProps } from "@/types/hiring";

/** HR files in brief, each opened or downloaded through a checked, logged, short-lived link. */
export function DocumentList({ documents, empty }: DocumentListProps) {
  if (!documents.length) return <p className="text-sm text-ink-500">{empty}</p>;
  return (
    <ul className="grid gap-2">
      {documents.map((document) => (
        <li key={document.id} className="flex items-center gap-3 rounded-xl p-3 ring-1 ring-line ring-inset">
          <FileText className="size-5 shrink-0 text-ink-400" aria-hidden="true" />
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="truncate text-sm font-medium text-ink-900">{document.filename}</span>
            <span className="truncate text-xs text-ink-500">
              {document.folderName ? `${document.folderName} · ` : ""}
              {formatBytes(document.sizeBytes)} · <LocalTime value={document.createdAt} format="date" />
            </span>
          </span>
          {document.visibility !== "hr_only" ? <Badge tone="warning">{documentVisibilities[document.visibility].label}</Badge> : null}
          {PREVIEWABLE_TYPES.includes(document.mimeType) ? <DocumentLinkButton documentId={document.id} filename={document.filename} mode="preview" /> : null}
          <DocumentLinkButton documentId={document.id} filename={document.filename} mode="download" />
        </li>
      ))}
    </ul>
  );
}
