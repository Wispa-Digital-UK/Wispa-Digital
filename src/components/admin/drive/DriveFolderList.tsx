import { Folder } from "lucide-react";
import { FolderNameDialog } from "@/components/admin/drive/FolderNameDialog";
import { DRIVE_ROOT } from "@/config/drive";
import { plural } from "@/lib/text";
import type { DriveFolderListProps } from "@/types/drive";

/** Each department's folder, with its jobs' folders inside. */
export function DriveFolderList({ groups }: DriveFolderListProps) {
  if (!groups.length) return <p className="text-sm text-ink-500">No departments yet.</p>;
  return (
    <ul className="divide-y divide-line">
      {groups.map((group) => (
        <li key={group.id} className="py-2">
          <div className="flex items-center gap-2">
            <Folder className="size-4 shrink-0 text-accent-600" aria-hidden="true" />
            <span className="min-w-0 flex-1 text-sm font-medium break-words text-ink-900">
              {group.shown}
              {group.shown === group.name ? null : <span className="ml-2 font-normal text-ink-500">for {group.name}</span>}
            </span>
            <FolderNameDialog kind="department" row={group} above={[DRIVE_ROOT]} />
          </div>
          {group.jobs.length ? (
            <details className="ml-6">
              <summary className="cursor-pointer text-[13px] text-ink-500 hover:text-ink-800">{plural(group.jobs.length, "job folder")}</summary>
              <ul className="mt-1">
                {group.jobs.map((job) => (
                  <li key={job.id} className="flex items-center gap-2 py-0.5">
                    <span className="min-w-0 flex-1 text-sm break-words text-ink-800">
                      {job.shown}
                      {job.shown === job.name ? null : <span className="ml-2 text-ink-500">for {job.name}</span>}
                    </span>
                    <FolderNameDialog kind="job" row={job} above={[DRIVE_ROOT, group.shown]} />
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
