import { File, FileArchive, FileImage, FileSpreadsheet, FileText, FileVideo, Presentation } from "lucide-react";
import { fileKind } from "@/lib/file-kind";
import { cn } from "@/lib/utils";
import type { FileKind, FileTypeIconProps } from "@/types/portal";

const looks: Record<FileKind, { icon: typeof File; tone: string }> = {
  pdf: { icon: FileText, tone: "bg-danger-50 text-danger-600" },
  image: { icon: FileImage, tone: "bg-accent-500/10 text-accent-600" },
  video: { icon: FileVideo, tone: "bg-sun-50 text-sun-700" },
  document: { icon: FileText, tone: "bg-accent-500/10 text-accent-700" },
  sheet: { icon: FileSpreadsheet, tone: "bg-success-50 text-success-600" },
  slides: { icon: Presentation, tone: "bg-warning-50 text-warning-700" },
  archive: { icon: FileArchive, tone: "bg-ink-100 text-ink-600" },
  other: { icon: File, tone: "bg-ink-100 text-ink-600" },
};

const boxes = { sm: "size-8 rounded-lg", md: "size-12 rounded-xl", lg: "size-16 rounded-2xl" };

/** A file's kind at a glance: a coloured tile with its icon, from its type or its name. */
export function FileTypeIcon({ name, mimeType, size = "md" }: FileTypeIconProps) {
  const { icon: Icon, tone } = looks[fileKind(name, mimeType)];
  return (
    <span className={cn("grid shrink-0 place-items-center", boxes[size], tone)} aria-hidden="true">
      <Icon className={size === "sm" ? "size-4" : size === "md" ? "size-5" : "size-6"} strokeWidth={1.75} />
    </span>
  );
}
