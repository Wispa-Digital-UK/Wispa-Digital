import { Paperclip } from "lucide-react";
import { cn, formatBytes } from "@/lib/utils";
import type { MessageThreadProps } from "@/types/portal";
import { LocalTime } from "@/components/ui/LocalTime";

/** A conversation, oldest first: the signed-in person's messages on the right, everyone else's on the left. */
export function MessageThread({ threadId, messages }: MessageThreadProps) {
  return (
    <ol className="space-y-5 px-5 py-5">
      {messages.map((message) => (
        <li key={message.id} className={cn("flex flex-col gap-1.5", message.mine ? "items-end" : "items-start")}>
          <p className="text-xs text-ink-500">
            <span className="font-medium text-ink-700">{message.mine ? "You" : message.authorName}</span>
            {message.authorType === "staff" ? " · Wispa team" : ""} · <LocalTime value={message.createdAt} />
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
            <ul className={cn("flex flex-wrap gap-2", message.mine && "justify-end")}>
              {message.attachments.map((file) => (
                <li key={file.id}>
                  <a
                    href={`/portal/messages/${threadId}/attachments/${file.id}`}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs font-medium text-ink-700 hover:border-ink-300 hover:text-ink-950"
                  >
                    <Paperclip className="size-3.5 shrink-0 text-ink-400" aria-hidden="true" />
                    <span className="min-w-0 truncate">{file.filename}</span>
                    <span className="text-ink-400">{formatBytes(file.size)}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
