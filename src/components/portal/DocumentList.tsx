import { Download, FileText } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { documentCategoryLabels, documentCategoryOrder } from "@/config/portal";
import { buttonClasses } from "@/lib/ui-classes";
import { formatBytes } from "@/lib/utils";
import type { DocumentListProps } from "@/types/portal";
import { LocalTime } from "@/components/ui/LocalTime";

/** Files shared with the client, grouped by kind (contracts, briefs…). Each downloads through a fresh signed link. */
export function DocumentList({ documents }: DocumentListProps) {
  if (documents.length === 0) {
    return <EmptyState title="No documents yet" description="Contracts, briefs and reports we share with you will be here to download." />;
  }
  const groups = documentCategoryOrder
    .map((category) => ({ category, items: documents.filter((document) => document.category === category) }))
    .filter((group) => group.items.length);

  return (
    <div className="divide-y divide-line">
      {groups.map((group) => (
        <section key={group.category} aria-labelledby={`documents-${group.category}`} className="px-5 py-4">
          <h2 id={`documents-${group.category}`} className="mb-2 text-xs font-semibold tracking-[0.08em] text-ink-500 uppercase">
            {documentCategoryLabels[group.category]}
          </h2>
          <ul className="space-y-1">
            {group.items.map((document) => (
              <li key={document.id} className="flex flex-wrap items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-paper/60">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-400/10 text-accent-700" aria-hidden="true">
                  <FileText className="size-5" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-ink-950">{document.title}</p>
                  <p className="truncate text-xs text-ink-500">
                    {document.filename} · {formatBytes(document.size)}
                    {document.projectName ? ` · ${document.projectName}` : ""} · Shared <LocalTime value={document.sharedAt} format="date" />
                  </p>
                </div>
                <a href={`/portal/documents/${document.id}/download`} className={buttonClasses("secondary", "sm")}>
                  <Download aria-hidden="true" /> Download<span className="sr-only"> {document.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
