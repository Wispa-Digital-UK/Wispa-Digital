import { fileKind } from "@/lib/file-kind";
import { cn, formatBytes } from "@/lib/utils";
import type { MessageThreadProps } from "@/types/portal";
import { LocalTime } from "@/components/ui/LocalTime";
import { FileTypeIcon } from "./FileTypeIcon";

/**
 * A conversation, oldest first: the signed-in person's messages on the right, everyone else's on the left, each with
 * a friendly time ("5 minutes ago", the full date on hover). Images show as small previews; other files as a tile.
 */
export function MessageThread({ threadId, messages }: MessageThreadProps) {
  return (
    <ol className="space-y-5 px-5 py-5">
      {messages.map((message) => (
        <li key={message.id} className={cn("flex flex-col gap-1.5", message.mine ? "items-end" : "items-start")}>
          <p className="text-xs text-ink-500">
            <span className="font-medium text-ink-700">{message.mine ? "You" : message.authorName}</span>
            {message.authorType === "staff" ? " · Wispa team" : ""} · <LocalTime value={message.createdAt} format="relative" />
          </p>
          <div
            className={cn(
              "max-w-[min(100%,40rem)] rounded-2xl px-4 py-3 text-[14px] leading-6 [overflow-wrap:anywhere] whitespace-pre-line",
              message.mine ? "rounded-tr-md bg-accent-400/15 text-ink-950 ring-1 ring-accent-400/30 ring-inset" : "rounded-tl-md bg-paper text-ink-900 ring-1 ring-line ring-inset",
            )}
          >
            {message.body}
          </div>
          {message.attachments.length ? (
            <ul className={cn("flex max-w-[min(100%,40rem)] flex-wrap gap-2", message.mine && "justify-end")}>
              {message.attachments.map((file) => {
                const href = `/portal/messages/${threadId}/attachments/${file.id}`;
                return (
                  <li key={file.id} className="max-w-full">
                    <a
                      href={href}
                      className="group flex max-w-full items-center gap-2.5 rounded-xl border border-line bg-card p-1.5 pr-3 text-xs font-medium text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-950"
                    >
                      {fileKind(file.filename) === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element -- a private file behind a signed-in route; each load asks for a fresh signed link
                        <img src={href} alt="" loading="lazy" decoding="async" className="size-12 shrink-0 rounded-lg bg-ink-100 object-cover" />
                      ) : (
                        <FileTypeIcon name={file.filename} size="sm" />
                      )}
                      <span className="min-w-0">
                        <span className="block truncate">{file.filename}</span>
                        <span className="block font-normal text-ink-400">{formatBytes(file.size)}</span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
