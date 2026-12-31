import { Lock, Paperclip } from "lucide-react";
import { ChatPicture } from "@/components/ui/ChatPicture";
import { LinkedText } from "@/components/ui/LinkedText";
import { LocalTime } from "@/components/ui/LocalTime";
import { fileKind } from "@/lib/file-kind";
import { cn, formatBytes } from "@/lib/utils";
import type { StaffMessageThreadProps } from "@/types/admin";

/** A client conversation as the team sees it: the client on the left, the team on the right, internal notes marked. */
export function StaffMessageThread({ threadId, messages }: StaffMessageThreadProps) {
  return (
    <ol className="space-y-5 px-5 py-5">
      {messages.map((message) => {
        const team = message.authorType === "staff";
        return (
          <li key={message.id} className={cn("flex flex-col gap-1.5", team ? "items-end" : "items-start")}>
            <p className="flex items-center gap-1.5 text-xs text-ink-500">
              {message.internal ? (
                <span className="inline-flex items-center gap-1 font-semibold text-warning-700">
                  <Lock className="size-3" aria-hidden="true" /> Internal note ·
                </span>
              ) : null}
              <span className="font-medium text-ink-700">{message.mine ? "You" : message.authorName}</span>
              {team ? null : " · Client"} · <LocalTime value={message.createdAt} />
            </p>
            <div
              className={cn(
                "max-w-[min(100%,40rem)] rounded-2xl px-4 py-3 text-[14px] leading-6 [overflow-wrap:anywhere] whitespace-pre-line",
                message.internal
                  ? "rounded-tr-md border border-dashed border-warning-600/40 bg-warning-50 text-ink-900"
                  : team
                    ? "rounded-tr-md bg-accent-50 text-ink-950 ring-1 ring-accent-200 ring-inset"
                    : "rounded-tl-md bg-paper text-ink-900 ring-1 ring-line ring-inset",
              )}
            >
              <LinkedText text={message.body} />
            </div>
            {message.attachments.length ? (
              <ul className={cn("flex flex-wrap gap-2", team && "justify-end")}>
                {message.attachments.map((file) => {
                  const href = `/admin/messages/${threadId}/attachments/${file.id}`;
                  return (
                    <li key={file.id} className="max-w-full">
                      {fileKind(file.filename) === "image" ? (
                        <ChatPicture href={href} filename={file.filename} size={file.size} />
                      ) : (
                        <a
                          href={href}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs font-medium text-ink-700 hover:border-ink-300 hover:text-ink-950"
                        >
                          <Paperclip className="size-3.5 shrink-0 text-ink-400" aria-hidden="true" />
                          <span className="min-w-0 truncate">{file.filename}</span>
                          <span className="text-ink-400">{formatBytes(file.size)}</span>
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
