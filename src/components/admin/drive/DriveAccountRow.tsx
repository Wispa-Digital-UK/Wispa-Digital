import { ExternalLink, Unplug } from "lucide-react";
import { disconnectDriveAction, makeActiveAction } from "@/app/admin/(shell)/hiring/settings/drive-actions";
import { SpaceMeter } from "@/components/admin/drive/SpaceMeter";
import { ActionButton } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { accountStatuses, SPACE_FULL } from "@/config/drive";
import { plural } from "@/lib/text";
import { buttonClasses } from "@/lib/ui-classes";
import type { DriveAccountRowProps } from "@/types/drive";

/** One Google account: what it is for now, its space and its CVs. */
export function DriveAccountRow({ account, isAdmin }: DriveAccountRowProps) {
  const { id, email, status, connected, spaceUsed, spaceLimit, percent, copies, folderUrl, documentsUrl } = account;
  const { label, tone } = accountStatuses[status];
  // One that was added for later has nothing in it yet, so “Old” would be the wrong word.
  const spare = status === "old" && copies === 0;
  return (
    <li className="grid gap-4 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="grid min-w-0 gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium break-all text-ink-950">{email}</span>
          {connected ? <Badge tone={spare ? "accent" : tone}>{spare ? "Ready" : label}</Badge> : <Badge tone="danger">Not connected</Badge>}
          <span className="text-[13px] text-ink-500 tabular-nums">{plural(copies, "CV")}</span>
        </div>
        <div className="max-w-md">
          <SpaceMeter label={`Space used in ${email}`} used={spaceUsed} limit={spaceLimit} percent={percent} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {folderUrl ? (
          <a href={folderUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "sm")}>
            Open in Google Drive <ExternalLink aria-label={`(${email}, opens in a new tab)`} />
          </a>
        ) : null}
        {documentsUrl ? (
          <a href={documentsUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "sm")}>
            Open HR documents <ExternalLink aria-label={`(${email}, opens in a new tab)`} />
          </a>
        ) : null}
        {isAdmin ? (
          <>
            {connected && status !== "active" && (percent ?? 0) < SPACE_FULL ? (
              <ActionButton action={makeActiveAction.bind(null, id)} ariaLabel={`Make ${email} active`}>
                Make active
              </ActionButton>
            ) : null}
            {connected ? (
              <ActionButton
                action={disconnectDriveAction.bind(null, id)}
                variant="ghost"
                ariaLabel={`Disconnect ${email}`}
                confirm={{
                  title: `Disconnect ${email}?`,
                  body: (
                    <p>
                      New files won’t be copied to it any more. Everything in it stays in Google Drive, and you can reconnect it later. To take the app’s access away at Google too, open the account’s settings and look under “Third-party apps”.
                    </p>
                  ),
                  confirmLabel: "Disconnect",
                }}
              >
                <Unplug aria-hidden="true" /> Disconnect
              </ActionButton>
            ) : (
              // A plain link: it leaves for Google's own page.
              <a href={`/api/drive/connect?account=${id}`} className={buttonClasses("primary", "sm")}>
                Reconnect
              </a>
            )}
          </>
        ) : null}
      </div>
    </li>
  );
}
