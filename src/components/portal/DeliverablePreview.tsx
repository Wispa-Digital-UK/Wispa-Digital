import { Package } from "lucide-react";
import { fileKind } from "@/lib/file-kind";
import type { DeliverablePreviewProps } from "@/types/portal";
import { FileTypeIcon } from "./FileTypeIcon";

/** A deliverable at a glance: its image as a thumbnail, a tile for any other kind of file, a parcel until there is one. */
export function DeliverablePreview({ deliverable }: DeliverablePreviewProps) {
  const { file } = deliverable;
  if (!file) {
    return (
      <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-ink-100 text-ink-400" aria-hidden="true">
        <Package className="size-6" strokeWidth={1.75} />
      </span>
    );
  }
  if (fileKind(file.name) !== "image") return <FileTypeIcon name={file.name} size="lg" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a private file behind a signed-in route; each load asks for a fresh signed link
    <img src={`/portal/deliverables/${deliverable.id}/download`} alt="" loading="lazy" decoding="async" className="size-16 shrink-0 rounded-2xl bg-ink-100 object-cover ring-1 ring-line" />
  );
}
