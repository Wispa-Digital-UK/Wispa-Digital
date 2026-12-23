import { Download, Trash2 } from "lucide-react";
import Link from "next/link";
import { removeSharedFileAction } from "@/app/portal/(app)/documents/actions";
import { ActionButton } from "@/components/admin/row-actions";
import { LocalTime } from "@/components/ui/LocalTime";
import { documentCategoryTags, fileKindLabels } from "@/config/portal";
import { fileKind } from "@/lib/file-kind";
import { buttonClasses } from "@/lib/ui-classes";
import { cn, formatBytes } from "@/lib/utils";
import type { DocumentCardProps } from "@/types/portal";
import { FileTypeIcon } from "./FileTypeIcon";

/** One file: its kind, title, size and date, the project it's for and who shared it, a download through a fresh signed link and, for the person who shared it, Remove. */
export function DocumentCard({ document }: DocumentCardProps) {
  return (
    <li className="flex flex-col rounded-card border border-line bg-card p-4 shadow-soft">
      <div className="flex items-start gap-3">
        <FileTypeIcon name={document.filename} mimeType={document.mimeType} />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[14px] leading-5 font-semibold text-ink-950 [overflow-wrap:anywhere]">{document.title}</p>
          <p className="mt-0.5 truncate text-xs text-ink-500" title={document.filename}>
            {fileKindLabels[fileKind(document.filename, document.mimeType)]} · {formatBytes(document.size)}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {document.projectId && document.projectName ? (
          <Link href={`/portal/projects/${document.projectId}`} className="rounded-full bg-accent-500/10 px-2.5 py-1 text-[11px] font-medium text-accent-700 hover:bg-accent-500/15">
            {document.projectName}
          </Link>
        ) : null}
        {document.fromClient ? null : <span className="rounded-full bg-ink-100 px-2.5 py-1 text-[11px] font-medium text-ink-600">{documentCategoryTags[document.category]}</span>}
      </div>
      <p className="mt-3 text-xs text-ink-500">
        {document.fromClient ? `Shared by ${document.mine ? "you" : (document.sharedBy ?? "your team")}` : "Shared by the team"} · <LocalTime value={document.sharedAt} format="date" />
      </p>
      <div className="mt-auto flex gap-2 pt-4">
        <a href={`/portal/documents/${document.id}/download`} className={cn(buttonClasses("secondary"), "flex-1")}>
          <Download aria-hidden="true" /> Download<span className="sr-only"> {document.title}</span>
        </a>
        {document.fromClient && document.mine ? (
          <ActionButton
            action={removeSharedFileAction.bind(null, document.id)}
            variant="ghost"
            ariaLabel={`Remove ${document.title}`}
            confirm={{ title: `Remove “${document.title}”?`, body: "The team can no longer see or download it.", confirmLabel: "Remove" }}
          >
            <Trash2 aria-hidden="true" /> Remove
          </ActionButton>
        ) : null}
      </div>
    </li>
  );
}
