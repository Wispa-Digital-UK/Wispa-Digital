import { AlertCircle, RotateCw } from "lucide-react";
import { ActionButton } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { emailKindLabels, emailKindTones } from "@/config/emails";
import type { EmailHistoryProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";
import { ShowMoreList } from "@/components/ui/ShowMoreList";

/**
 * Emails sent about a record, newest first: the latest five, and a button for the rest. Each opens to the text that was
 * sent. The list keeps to its card's width: a long subject is cut short and a long link wraps, so neither pushes the
 * card into the one beside it.
 */
export function EmailHistory({ emails, empty = "No emails sent from the admin yet.", retry }: EmailHistoryProps) {
  if (!emails.length) return <p className="text-sm text-ink-500">{empty}</p>;
  return (
    <ShowMoreList
      noun="emails"
      className="grid grid-cols-1 gap-2"
      items={emails.map((email) => (
        <li key={email.id}>
          <details className="group rounded-xl ring-1 ring-line ring-inset open:bg-ink-950/[0.02]">
            <summary className="flex cursor-pointer list-none items-start gap-3 px-3.5 py-3 [&::-webkit-details-marker]:hidden">
              <Badge tone={email.status === "failed" ? "danger" : emailKindTones[email.kind]} className="mt-0.5 shrink-0">
                {email.status === "failed" ? "Failed" : emailKindLabels[email.kind]}
              </Badge>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink-900">{email.subject}</span>
                <span className="block truncate text-xs text-ink-500">
                  To {email.to} · <LocalTime value={email.createdAt} />
                  {email.sentByName ? ` · ${email.sentByName}` : ""}
                </span>
              </span>
            </summary>
            <div className="border-t border-line px-3.5 py-3">
              {email.error ? (
                <p className="mb-2 flex items-start gap-1.5 text-xs wrap-anywhere text-danger-600">
                  <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden="true" /> {email.error}
                </p>
              ) : null}
              <p className="max-h-72 overflow-y-auto text-[13px] leading-6 whitespace-pre-wrap text-ink-700 wrap-anywhere">{email.body}</p>
              {retry && email.status === "failed" ? (
                <div className="mt-3">
                  <ActionButton action={retry.bind(null, email.id)} size="sm">
                    <RotateCw aria-hidden="true" /> Send again
                  </ActionButton>
                </div>
              ) : null}
            </div>
          </details>
        </li>
      ))}
    />
  );
}
