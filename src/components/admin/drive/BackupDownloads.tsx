import { Download } from "lucide-react";
import { hiringPaths } from "@/lib/hiring-links";
import { plural } from "@/lib/text";
import { buttonClasses } from "@/lib/ui-classes";
import { listHref } from "@/lib/url";
import { formatBytes } from "@/lib/utils";
import type { BackupDownloadsProps, BackupPart } from "@/types/drive";

const hrefOf = ({ department, year }: BackupPart) => listHref(`${hiringPaths.settings}/backup`, { department: department ?? undefined, year: year ? String(year) : undefined });
const sizeOf = ({ files, bytes }: BackupPart) => `${plural(files, "CV")}${bytes ? `, ${formatBytes(bytes)}` : ""}`;

/** One ZIP with everything, or one for each part when that would be too large. */
export function BackupDownloads({ parts }: BackupDownloadsProps) {
  const [first] = parts;
  if (!first) return null;
  if (parts.length === 1) {
    return (
      <a href={hrefOf(first)} download className={buttonClasses("secondary", "md")} title={sizeOf(first)}>
        <Download aria-hidden="true" /> Download backup
      </a>
    );
  }
  return (
    <details className="w-full">
      <summary className={buttonClasses("secondary", "md", "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
        <Download aria-hidden="true" /> Download backup in {parts.length} parts
      </summary>
      <ul className="mt-3 divide-y divide-line rounded-xl border border-line px-4">
        {parts.map((part) => (
          <li key={part.label} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
            <span className="text-ink-900">
              {part.label} <span className="text-ink-500">({sizeOf(part)})</span>
            </span>
            <a href={hrefOf(part)} download className={buttonClasses("ghost", "sm")} aria-label={`Download ${part.label}`}>
              <Download aria-hidden="true" /> Download
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
