import { ArchiveButton } from "@/components/admin/hiring/ArchiveButton";
import { LocalTime } from "@/components/ui/LocalTime";
import type { ArchivedNoticeProps } from "@/types/hiring";

/** Says that someone is off the lists, since when and by whom, with the way back. */
export function ArchivedNotice({ applicationId, archivedAt, byName, canRestore }: ArchivedNoticeProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-warning-50 px-4 py-3 text-sm text-ink-800 ring-1 ring-warning-500/25 ring-inset">
      <p>
        Archived on <LocalTime value={archivedAt} format="date" />
        {byName ? ` by ${byName}` : ""}. Everything is kept. Restore them to make changes.
      </p>
      {canRestore ? <ArchiveButton applicationId={applicationId} archived /> : null}
    </div>
  );
}
