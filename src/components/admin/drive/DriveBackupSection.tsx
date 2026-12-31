import { CloudUpload, Plus } from "lucide-react";
import { backUpNowAction, retryRemovalAction } from "@/app/admin/(shell)/hiring/settings/drive-actions";
import { BackupDownloads } from "@/components/admin/drive/BackupDownloads";
import { DriveAccountRow } from "@/components/admin/drive/DriveAccountRow";
import { DriveFolderList } from "@/components/admin/drive/DriveFolderList";
import { DriveNotice } from "@/components/admin/drive/DriveNotice";
import { DriveNumbers } from "@/components/admin/drive/DriveNumbers";
import { DriveSetupHelp } from "@/components/admin/drive/DriveSetupHelp";
import { DriveTraceList } from "@/components/admin/drive/DriveTraceList";
import { SpaceMeter } from "@/components/admin/drive/SpaceMeter";
import { ActionButton } from "@/components/admin/row-actions";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { connectMessages, DRIVE_DOCUMENTS, DRIVE_EXPORTS, DRIVE_PRIVATE, DRIVE_ROOT, NO_SPACE, SPACE_FULL, SPACE_WARN } from "@/config/drive";
import { buttonClasses } from "@/lib/ui-classes";
import { listBackupParts } from "@/services/backup-download";
import { driveRedirectUrl } from "@/services/drive-connections";
import { getDriveStatus, listFolderNames } from "@/services/drive-status";
import type { DriveBackupSectionProps, DriveConnectCode } from "@/types/drive";

/** “Google Drive backup” on Hiring settings. Admins run it; HR sees how it is going and names the folders. */
export async function DriveBackupSection({ actor, outcome }: DriveBackupSectionProps) {
  const isAdmin = actor.role === "admin";
  const [status, folders, parts] = await Promise.all([getDriveStatus(actor), listFolderNames(actor), isAdmin ? listBackupParts(actor) : []]);
  const { readiness, accounts, lastRun, leftToRemove, ownerless, space } = status;
  const lostCvs = ownerless.filter((trace) => trace.kind === "copy");
  const lostDocuments = ownerless.filter((trace) => trace.kind === "document");
  const connected = accounts.some((account) => account.connected);
  const room = accounts.some((account) => account.connected && (account.percent ?? 0) < SPACE_FULL);
  const problem = room ? lastRun?.problem : lastRun?.problem?.replace(NO_SPACE, "").trim();
  // The word stays in the address, so the hint to start the first backup goes once there has been one.
  const back = outcome && Object.hasOwn(connectMessages, outcome) && !(outcome === "connected" && status.lastGoodAt) ? connectMessages[outcome as DriveConnectCode] : null;
  const supabase = space ? Math.max(space.database.percent, space.files.percent) : 0;
  const connect = (
    // A plain link: it leaves for Google's own page.
    <a href="/api/drive/connect" className={buttonClasses(accounts.length ? "secondary" : "primary", "md")}>
      <Plus aria-hidden="true" /> {accounts.length ? "Add another account" : "Connect Google Drive"}
    </a>
  );

  return (
    <Card>
      <CardHeader title="Google Drive backup" description="Every CV, HR document and the candidate list get a second copy in Google Drive, once a day. The portal stays the main place: changes in Drive don’t come back here." />
      <CardBody className="grid gap-6">
        {back ? <DriveNotice tone={back.ok ? "success" : "danger"}>{back.message}</DriveNotice> : null}
        {readiness.ok ? null : <DriveNotice tone={accounts.length ? "danger" : "warning"}>{readiness.message}</DriveNotice>}
        {problem && readiness.ok && accounts.length ? <DriveNotice tone="danger">{problem}</DriveNotice> : null}
        {readiness.ok && connected && !room ? (
          <DriveNotice tone="danger">
            <p>Every connected account is full. New files are safe in the portal and wait for their copy until you add another account.</p>
            {isAdmin ? <div className="mt-3">{connect}</div> : null}
          </DriveNotice>
        ) : null}

        {accounts.length ? <DriveNumbers status={status} /> : null}
        {isAdmin ? (
          <div className="flex flex-wrap items-start gap-2">
            {readiness.ok && connected ? (
              <ActionButton action={backUpNowAction} variant="primary" size="md">
                <CloudUpload aria-hidden="true" /> {lastRun?.running ? "Backup running…" : "Back up now"}
              </ActionButton>
            ) : null}
            {readiness.ok ? connect : null}
            <BackupDownloads parts={parts} />
          </div>
        ) : !accounts.length ? (
          <p className="text-sm text-ink-600">Not connected yet. Ask an admin to connect a Google account.</p>
        ) : null}

        {accounts.length ? (
          <section aria-labelledby="drive-accounts">
            <h3 id="drive-accounts" className="text-sm font-semibold text-ink-950">
              Google accounts
            </h3>
            <ul className="divide-y divide-line">
              {accounts.map((account) => (
                <DriveAccountRow key={account.id} account={account} isAdmin={isAdmin} />
              ))}
            </ul>
            <div className="mt-2 grid gap-1.5 rounded-xl bg-ink-950/[0.03] px-4 py-3 text-[13px] leading-5 text-ink-600">
              <p>
                To let HR open the CVs, share the folder “{DRIVE_ROOT}” with them in Google Drive as <strong>Viewer</strong>. Until then, “Open in Google Drive” only works for someone signed in to that Google account. The app never shares anything itself. Keep “{DRIVE_EXPORTS}” to admins: it has notes and decisions in it.
              </p>
              {status.documents ? (
                <p>
                  HR documents go to a folder of their own, “{DRIVE_DOCUMENTS}”. It can have contracts and employee records in it, so share it only with people who may read all of that. Admin-only files go to “{DRIVE_PRIVATE}”: don’t share that one.
                </p>
              ) : null}
              <p>When someone leaves the team, remove their access to the folders in Google Drive too.</p>
            </div>
          </section>
        ) : null}

        {leftToRemove.length ? (
          <section aria-labelledby="drive-left" className="rounded-xl border border-danger-500/30 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 id="drive-left" className="text-sm font-semibold text-ink-950">
                Still in Google Drive
              </h3>
              {readiness.ok ? <ActionButton action={retryRemovalAction}>Try again</ActionButton> : null}
            </div>
            <p className="mt-1 text-[13px] text-ink-600">These were removed from the portal, but aren’t deleted from Google Drive yet.</p>
            <DriveTraceList traces={leftToRemove} action="removed" />
          </section>
        ) : null}

        {lostCvs.length ? (
          <section aria-labelledby="drive-ownerless">
            <h3 id="drive-ownerless" className="text-sm font-semibold text-ink-950">
              CVs of people who aren’t in the portal any more
            </h3>
            <DriveTraceList traces={lostCvs} action={readiness.ok ? "remove" : undefined} />
          </section>
        ) : null}

        {lostDocuments.length ? (
          <section aria-labelledby="drive-lost-documents">
            <h3 id="drive-lost-documents" className="text-sm font-semibold text-ink-950">
              HR documents deleted from the portal
            </h3>
            <p className="mt-1 text-[13px] text-ink-600">Their copies are still in Google Drive, in case one was deleted by mistake. Remove the ones you don’t need.</p>
            <DriveTraceList traces={lostDocuments} action={readiness.ok ? "remove" : undefined} />
          </section>
        ) : null}

        <details>
          <summary className="cursor-pointer text-sm font-medium text-ink-900">Drive folders</summary>
          <p className="mt-2 text-[13px] text-ink-600">CVs are sorted by department, job and year, and HR documents by the folders you made in Documents. A CV folder has its department’s or job’s name unless you give it another one.</p>
          <div className="mt-2">
            <DriveFolderList groups={folders} />
          </div>
        </details>

        {space ? (
          <details open={supabase >= SPACE_WARN}>
            <summary className="cursor-pointer text-sm font-medium text-ink-900">Space in the portal itself</summary>
            {supabase >= SPACE_WARN ? <p className="mt-2 text-sm text-ink-800">It is filling up. Plan for a bigger Supabase plan, or free some space, before it is full.</p> : null}
            <div className="mt-3 grid gap-5 sm:grid-cols-2">
              <div>
                <h4 className="mb-1 text-[13px] font-medium text-ink-800">Files (CVs, documents, pictures)</h4>
                <SpaceMeter label="Files in the portal" {...space.files} />
              </div>
              <div>
                <h4 className="mb-1 text-[13px] font-medium text-ink-800">Database (everything else)</h4>
                <SpaceMeter label="Database of the portal" {...space.database} />
              </div>
            </div>
          </details>
        ) : null}

        {isAdmin ? <DriveSetupHelp redirectUrl={driveRedirectUrl()} open={!readiness.ok && (readiness.reason === "keys" || readiness.reason === "token_key")} /> : null}
      </CardBody>
    </Card>
  );
}
