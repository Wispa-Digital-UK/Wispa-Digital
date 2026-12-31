import { ExternalLink } from "lucide-react";
import { removedByHandAction, removeOwnerlessAction } from "@/app/admin/(shell)/hiring/settings/drive-actions";
import { ActionButton } from "@/components/admin/row-actions";
import type { DriveTraceListProps } from "@/types/drive";

/** Files in Google Drive, each with its account and a link. */
export function DriveTraceList({ traces, action }: DriveTraceListProps) {
  return (
    <ul className="divide-y divide-line">
      {traces.map(({ id, kind, fileName, email, url, problem }) => (
        <li key={id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5">
          <div className="min-w-0">
            <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1.5 text-sm font-medium break-words text-ink-900 underline-offset-2 hover:text-accent-700 hover:underline">
              {fileName} <ExternalLink className="size-3.5 shrink-0 text-ink-400" aria-label="(opens Google Drive)" />
            </a>
            <p className="text-[13px] text-ink-500">
              {email}
              {problem ? ` · ${problem}` : null}
            </p>
          </div>
          {action === "removed" ? (
            <ActionButton
              action={removedByHandAction.bind(null, id)}
              variant="ghost"
              ariaLabel={`I deleted ${fileName} by hand`}
              confirm={{ title: "Did you delete it in Google Drive?", body: <p>Only say yes when it is gone from Google Drive, and from its bin too. It then comes off this list and isn’t looked for again.</p>, confirmLabel: "Yes, it’s gone" }}
            >
              I deleted it by hand
            </ActionButton>
          ) : null}
          {action === "remove" ? (
            <ActionButton
              action={removeOwnerlessAction.bind(null, id)}
              variant="ghost"
              ariaLabel={`Remove ${fileName} from Google Drive`}
              confirm={{ title: kind === "document" ? "Remove this document from Google Drive?" : "Remove this CV from Google Drive?", body: <p>It is deleted for good. This can’t be undone.</p>, confirmLabel: "Remove" }}
            >
              Remove
            </ActionButton>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
