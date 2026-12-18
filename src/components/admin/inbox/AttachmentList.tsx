import { Download, FileText } from "lucide-react";
import { formatBytes } from "@/lib/utils";
import type { AttachmentListProps } from "@/types/admin";

/** Files a visitor attached to an enquiry. Each link signs a fresh download when it's opened. */
export function AttachmentList({ enquiryId, attachments }: AttachmentListProps) {
  return (
    <ul className="grid gap-2">
      {attachments.map((file) => (
        <li key={file.id}>
          <a
            href={`/admin/enquiries/${enquiryId}/attachments/${file.id}`}
            className="group flex items-center gap-3 rounded-xl bg-card px-3 py-2.5 ring-1 ring-line transition-[box-shadow,background-color] duration-150 ring-inset hover:bg-ink-50 hover:ring-ink-200"
          >
            <span className="grid size-9 flex-none place-items-center rounded-lg bg-accent-50 text-accent-700" aria-hidden="true">
              <FileText className="size-4.5" strokeWidth={1.75} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-ink-900">{file.filename}</span>
              <span className="block text-xs text-ink-500">{formatBytes(file.sizeBytes)}</span>
            </span>
            <Download className="size-4 flex-none text-ink-400 transition-colors group-hover:text-ink-700" aria-hidden="true" />
            <span className="sr-only">Download</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
