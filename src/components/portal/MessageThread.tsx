import { LocalTime } from "@/components/ui/LocalTime";
import { fileKind } from "@/lib/file-kind";
import { cn, formatBytes } from "@/lib/utils";
import type { MessageThreadProps } from "@/types/portal";
import { ChatAvatar } from "./ChatAvatar";
import { FileTypeIcon } from "./FileTypeIcon";
import { MessageDayDivider } from "./MessageDayDivider";

/** Messages from one person this close together read as one run: one face and name for the lot. */
const RUN_MINUTES = 10;

/**
 * A conversation, oldest first, like a chat: the day above each day's first message, the signed-in person's messages
 * on the right in teal, everyone else's on the left with their face, the team marked as such, and each with a friendly
 * time ("5 minutes ago", the full date on hover). Images show as small previews; other files as a tile.
 */
export function MessageThread({ threadId, messages }: MessageThreadProps) {
  return (
    <ol className="space-y-4 px-4 py-6 sm:px-6">
      {messages.map((message, index) => {
        const previous = index > 0 ? messages[index - 1] : null;
        const staff = message.authorType === "staff";
        const sameRun =
          previous !== null &&
          previous.authorName === message.authorName &&
          previous.authorType === message.authorType &&
          Date.parse(message.createdAt) - Date.parse(previous.createdAt) < RUN_MINUTES * 60_000;
        return (
          <li key={message.id} className={cn("space-y-4", sameRun && "-mt-2")}>
            <MessageDayDivider value={message.createdAt} previous={previous?.createdAt ?? null} />
            <div className={cn("flex items-end gap-3", message.mine && "flex-row-reverse")}>
              {sameRun ? <span className="w-9 shrink-0" aria-hidden="true" /> : <ChatAvatar name={message.authorName} photo={message.photo} staff={staff} className="size-9 text-xs" />}
              <div className={cn("flex max-w-[min(85%,40rem)] min-w-0 flex-col gap-1.5", message.mine ? "items-end" : "items-start")}>
                {sameRun ? null : (
                  <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-500">
                    <span className="font-semibold text-ink-800">{message.mine ? "You" : message.authorName}</span>
                    {staff ? (
                      <span className="rounded-full bg-accent-400/10 px-1.5 py-px text-[10px] font-semibold tracking-wide text-accent-700 ring-1 ring-accent-400/20 ring-inset">
                        Wispa team
                      </span>
                    ) : null}
                    <span aria-hidden="true">·</span>
                    <LocalTime value={message.createdAt} format="relative" />
                  </p>
                )}
                <div
                  className={cn(
                    "rounded-2xl px-4 py-3 text-[14px] leading-6 [overflow-wrap:anywhere] whitespace-pre-line shadow-soft",
                    message.mine
                      ? "rounded-br-md bg-linear-to-br from-accent-400/25 to-accent-400/10 text-ink-950 ring-1 ring-accent-400/30 ring-inset"
                      : staff
                        ? "rounded-bl-md bg-ink-50 text-ink-900 ring-1 ring-line ring-inset"
                        : "rounded-bl-md bg-paper text-ink-900 ring-1 ring-line ring-inset",
                  )}
                >
                  {message.body}
                </div>
                {message.attachments.length ? (
                  <ul className={cn("flex max-w-full flex-wrap gap-2", message.mine && "justify-end")}>
                    {message.attachments.map((file) => {
                      const href = `/portal/messages/${threadId}/attachments/${file.id}`;
                      return (
                        <li key={file.id} className="max-w-full">
                          <a
                            href={href}
                            className="group flex max-w-full items-center gap-2.5 rounded-xl border border-line bg-card p-1.5 pr-3 text-xs font-medium text-ink-700 shadow-soft transition-colors hover:border-accent-400/40 hover:text-ink-950"
                          >
                            {fileKind(file.filename) === "image" ? (
                              // eslint-disable-next-line @next/next/no-img-element -- a private file behind a signed-in route; each load asks for a fresh signed link
                              <img src={href} alt="" loading="lazy" decoding="async" className="size-14 shrink-0 rounded-lg bg-ink-100 object-cover" />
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
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
