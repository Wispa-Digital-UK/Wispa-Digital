import { Archive, ArchiveRestore } from "lucide-react";
import { archiveApplicantsAction, restoreApplicantsAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { ActionButton } from "@/components/admin/row-actions";
import type { ArchiveButtonProps } from "@/types/hiring";

/** Takes someone off the lists, or puts them back. Nothing is lost either way, so it runs at once. */
export function ArchiveButton({ applicationId, archived, redirectTo }: ArchiveButtonProps) {
  const Icon = archived ? ArchiveRestore : Archive;
  const action = archived ? restoreApplicantsAction : archiveApplicantsAction;
  return (
    <ActionButton action={action.bind(null, [applicationId])} redirectTo={redirectTo}>
      <Icon aria-hidden="true" /> {archived ? "Restore" : "Archive"}
    </ActionButton>
  );
}
