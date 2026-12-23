import { MessageSquareQuote, Paperclip } from "lucide-react";
import { LocalTime } from "@/components/ui/LocalTime";
import { cn, formatBytes } from "@/lib/utils";
import type { DeliverableRequestListProps } from "@/types/portal";

/**
 * Everything the client asked us to change on this piece of work, oldest first, as a timeline: their first notes from
 * the review, then each request added since, with who added it, when, and any file.
 */
export function DeliverableRequestList({ deliverable }: DeliverableRequestListProps) {
  const base = `/portal/deliverables/${deliverable.id}/download`;
  const entries = [
    ...(deliverable.clientNote || deliverable.yourFile
      ? [{ id: "first", label: "Your first notes", note: deliverable.clientNote, file: deliverable.yourFile, href: `${base}?file=yours`, at: deliverable.respondedAt }]
      : []),
    ...deliverable.requests.map((request) => ({
      id: request.id,
      label: request.mine ? "You added" : `${request.authorName} added`,
      note: request.note,
      file: request.file,
      href: `${base}?request=${request.id}`,
      at: request.createdAt,
    })),
  ];
  if (!entries.length) return null;
  return (
    <div className="rounded-2xl border border-warning-600/20 bg-warning-50 px-4 py-3.5">
      <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-warning-700 uppercase">
        <MessageSquareQuote className="size-4" aria-hidden="true" /> Your requests
        {entries.length > 1 ? <span className="rounded-full bg-warning-600/15 px-1.5 text-[11px] tabular-nums">{entries.length}</span> : null}
      </p>
      <ol className="mt-3 space-y-3">
        {entries.map((entry, index) => (
          <li key={entry.id} className="relative pl-5">
            {index < entries.length - 1 ? <span className="absolute top-3 bottom-[-0.75rem] left-[5px] w-px bg-warning-600/25" aria-hidden="true" /> : null}
            <span className={cn("absolute top-1.5 left-0 size-[11px] rounded-full ring-2 ring-warning-50", index === entries.length - 1 ? "bg-warning-500" : "bg-warning-600/40")} aria-hidden="true" />
            <p className="text-xs text-warning-700">
              <span className="font-semibold">{entry.label}</span>
              {entry.at ? (
                <>
                  {" · "}
                  <LocalTime value={entry.at} format="relative" />
                </>
              ) : null}
            </p>
            {entry.note ? <p className="mt-0.5 text-[13px] leading-6 whitespace-pre-line text-ink-900">{entry.note}</p> : null}
            {entry.file ? (
              <a
                href={entry.href}
                className="mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-lg bg-card/60 px-2.5 py-1 text-[13px] font-medium text-warning-700 ring-1 ring-warning-600/20 hover:bg-card"
              >
                <Paperclip className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 truncate">{entry.file.name}</span>
                <span className="shrink-0 opacity-75">{formatBytes(entry.file.size)}</span>
              </a>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
