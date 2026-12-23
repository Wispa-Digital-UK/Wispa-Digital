import { Download, FileText, FileUp, Trash2 } from "lucide-react";
import { removeSharedFileAction } from "@/app/portal/(app)/documents/actions";
import { ActionButton } from "@/components/admin/row-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocalTime } from "@/components/ui/LocalTime";
import { documentCategoryLabels, documentCategoryOrder } from "@/config/portal";
import { buttonClasses } from "@/lib/ui-classes";
import { formatBytes } from "@/lib/utils";
import type { DocumentListProps } from "@/types/portal";

/**
 * The client's files: what the team shared, grouped by kind (contracts, briefs…), then what the client's people shared
 * with the team. Each downloads through a fresh signed link; whoever shared a file may take it back.
 */
export function DocumentList({ documents }: DocumentListProps) {
  if (documents.length === 0) {
    return <EmptyState title="No documents yet" description="Contracts, briefs and reports we share with you will be here to download, and so will files you share with us." />;
  }
  const groups = [
    ...documentCategoryOrder.map((category) => ({
      key: category,
      heading: documentCategoryLabels[category],
      items: documents.filter((document) => !document.fromClient && document.category === category),
    })),
    { key: "shared", heading: "Shared with the team", items: documents.filter((document) => document.fromClient) },
  ].filter((group) => group.items.length);

  return (
    <div className="divide-y divide-line">
      {groups.map((group) => (
        <section key={group.key} aria-labelledby={`documents-${group.key}`} className="px-5 py-4">
          <h2 id={`documents-${group.key}`} className="mb-2 text-xs font-semibold tracking-[0.08em] text-ink-500 uppercase">
            {group.heading}
          </h2>
          <ul className="space-y-1">
            {group.items.map((document) => (
              <li key={document.id} className="flex flex-wrap items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-paper/60">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-400/10 text-accent-700" aria-hidden="true">
                  {document.fromClient ? <FileUp className="size-5" strokeWidth={1.75} /> : <FileText className="size-5" strokeWidth={1.75} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-ink-950">{document.title}</p>
                  <p className="truncate text-xs text-ink-500">
                    {document.filename} · {formatBytes(document.size)}
                    {document.projectName ? ` · ${document.projectName}` : ""} · {document.fromClient ? `Shared by ${document.mine ? "you" : (document.sharedBy ?? "your team")}` : "Shared"}{" "}
                    <LocalTime value={document.sharedAt} format="date" />
                  </p>
                </div>
                <div className="flex gap-2">
                  <a href={`/portal/documents/${document.id}/download`} className={buttonClasses("secondary", "sm")}>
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
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
