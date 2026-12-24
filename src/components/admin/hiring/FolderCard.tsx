import { Folder, Lock } from "lucide-react";
import Link from "next/link";
import { deleteFolderAction, moveFolderAction } from "@/app/admin/(shell)/hiring/documents/actions";
import { DeleteAction } from "@/components/admin/data-table";
import { FolderDialog } from "@/components/admin/hiring/FolderDialog";
import { MoveDialog } from "@/components/admin/hiring/MoveDialog";
import { Badge } from "@/components/ui/Badge";
import { documentVisibilities } from "@/config/hiring";
import { documentsHref } from "@/lib/hiring-links";
import { plural } from "@/lib/text";
import type { FolderCardProps } from "@/types/hiring";

/** One folder: open it, or edit, move and delete it with the right access. */
export function FolderCard({ folder, access, folders, departments, jobs }: FolderCardProps) {
  const contents = [folder.folderCount ? plural(folder.folderCount, "folder") : "", folder.documentCount ? plural(folder.documentCount, "file") : ""].filter(Boolean).join(" · ");
  return (
    <li className="group relative flex flex-col rounded-2xl bg-card p-4 shadow-soft ring-1 ring-line transition-[box-shadow,translate] duration-200 hover:-translate-y-0.5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-500/10 text-accent-600" aria-hidden="true">
          <Folder className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <Link href={documentsHref({ folder: folder.id })} className="block truncate text-sm font-semibold text-ink-950 after:absolute after:inset-0 hover:underline">
            {folder.name}
          </Link>
          <p className="truncate text-xs text-ink-500">{contents || "Empty"}</p>
        </div>
        {folder.visibility !== "hr_only" ? (
          <Badge tone="warning" className="relative shrink-0">
            <Lock className="size-3" aria-hidden="true" /> {documentVisibilities[folder.visibility].label}
          </Badge>
        ) : null}
      </div>
      {folder.departmentName || folder.jobTitle ? (
        <p className="mt-3 truncate text-xs text-ink-500">{[folder.departmentName, folder.jobTitle].filter(Boolean).join(" · ")}</p>
      ) : null}
      {access.edit || access.delete ? (
        <div className="relative mt-3 flex items-center justify-end gap-1 border-t border-line pt-2">
          {access.edit ? <FolderDialog folder={folder} parentId={folder.parentId} isAdmin={access.admin} departments={departments} jobs={jobs} /> : null}
          {access.edit ? (
            <MoveDialog
              action={moveFolderAction.bind(null, folder.id)}
              name={folder.name}
              folders={folders.filter((option) => option.value !== folder.id)}
              currentFolderId={folder.parentId}
              allowTop
            />
          ) : null}
          {access.delete ? (
            <DeleteAction
              action={deleteFolderAction.bind(null, folder.id)}
              label={folder.name}
              title={`Delete the folder “${folder.name}”?`}
              body={contents ? `Everything in it (${contents}, and anything in its folders) is permanently deleted.` : "The empty folder is deleted."}
            />
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
