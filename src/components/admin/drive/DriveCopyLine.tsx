import { CloudCheck, CloudUpload, ExternalLink } from "lucide-react";
import { LocalTime } from "@/components/ui/LocalTime";
import type { DriveCopyLineProps } from "@/types/drive";

/** On a profile, whether the CV has its second copy. */
export function DriveCopyLine({ copy }: DriveCopyLineProps) {
  if (!copy.savedAt || !copy.url) {
    return (
      <p className="flex items-center gap-2 text-[13px] text-ink-500">
        <CloudUpload className="size-4 shrink-0" aria-hidden="true" /> Waiting for backup
      </p>
    );
  }
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-600">
      <CloudCheck className="size-4 shrink-0 text-success-600" aria-hidden="true" />
      <span>
        Backup copy: saved on <LocalTime value={copy.savedAt} format="date" />
      </span>
      <a href={copy.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-accent-700 hover:underline">
        Open in Drive <ExternalLink className="size-3.5" aria-label="(opens in a new tab)" />
      </a>
    </p>
  );
}
