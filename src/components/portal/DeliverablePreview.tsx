import { Package } from "lucide-react";
import { fileKind } from "@/lib/file-kind";
import { cn } from "@/lib/utils";
import type { DeliverableStatus } from "@/types/models/portal";
import type { DeliverablePreviewProps } from "@/types/portal";
import { FileTypeIcon } from "./FileTypeIcon";

/** Each status tints the banner: teal waiting for review, amber being changed, green approved, grey in the works. */
const tints: Record<DeliverableStatus, { wash: string; glow: string }> = {
  awaiting_approval: { wash: "from-accent-400/25 via-accent-400/[0.06]", glow: "bg-accent-400/30" },
  changes_requested: { wash: "from-warning-500/25 via-warning-500/[0.06]", glow: "bg-warning-500/25" },
  in_progress: { wash: "from-ink-300/50 via-ink-200/20", glow: "bg-sky-400/15" },
  approved: { wash: "from-success-500/25 via-success-500/[0.06]", glow: "bg-success-500/25" },
};

/**
 * The top of a deliverable's card: an image shows as itself, any other file as its tile on a glowing wash in the
 * status's colour, and a parcel until there is a file.
 */
export function DeliverablePreview({ deliverable }: DeliverablePreviewProps) {
  const { file } = deliverable;
  const tint = tints[deliverable.status];
  if (file && fileKind(file.name) === "image") {
    return (
      <div className="relative h-40 overflow-hidden bg-ink-100">
        {/* eslint-disable-next-line @next/next/no-img-element -- a private file behind a signed-in route; each load asks for a fresh signed link */}
        <img
          src={`/portal/deliverables/${deliverable.id}/download`}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
        />
        <span className="absolute inset-0 bg-linear-to-t from-card/80 via-transparent to-paper/40" aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className={cn("relative grid h-40 place-items-center overflow-hidden bg-linear-to-br to-transparent", tint.wash)} aria-hidden="true">
      <span className="bg-grid absolute inset-0 opacity-70" />
      <span className={cn("absolute -right-10 -bottom-12 size-40 rounded-full blur-3xl", tint.glow)} />
      <span className="relative transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-105 motion-reduce:transition-none">
        {file ? (
          <span className="block rounded-2xl shadow-lift ring-1 ring-white/10">
            <FileTypeIcon name={file.name} size="lg" />
          </span>
        ) : (
          <span className="grid size-16 place-items-center rounded-2xl bg-card/80 text-ink-500 shadow-lift ring-1 ring-line">
            <Package className="size-7" strokeWidth={1.5} />
          </span>
        )}
      </span>
    </div>
  );
}
