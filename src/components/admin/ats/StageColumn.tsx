import { ArrowRight, ChevronsLeft, ChevronsRight, UserRound } from "lucide-react";
import Link from "next/link";
import { ApplicantCard } from "@/components/admin/ats/ApplicantCard";
import { atsStages } from "@/config/ats";
import { cn } from "@/lib/utils";
import type { StageColumnProps } from "@/types/admin";

/** One stage on the board: a tinted header with its glowing line, name and count, and its cards scrolling underneath. Cards can be dropped on it, folded or not. */
export function StageColumn({
  status,
  items,
  total,
  over,
  allowed,
  folded,
  onFold,
  draggingId,
  openHref,
  received,
  viewAllHref,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragStart,
  onDragEnd,
}: StageColumnProps) {
  const stage = atsStages[status];
  return (
    <section
      aria-labelledby={`stage-${status}`}
      onDragOver={(event) => {
        if (!onDragOver()) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onDragLeave();
      }}
      onDrop={(event) => {
        event.preventDefault();
        onDrop();
      }}
      className={cn(
        "board-column max-h-[calc(100dvh-15rem)] min-h-[440px] transition-opacity duration-150",
        folded ? "w-14 shrink-0" : "min-w-56 flex-1 basis-56",
        allowed === false && "opacity-35",
        allowed && "ring-2 ring-teal-400/50",
        over && allowed !== false && "board-column-over",
      )}
    >
      <div className={cn("board-tint", stage.tint)} aria-hidden="true" />
      <span className={cn("board-line", stage.dot)} aria-hidden="true" />
      {folded ? (
        <button
          type="button"
          onClick={onFold}
          aria-expanded={false}
          className="flex flex-1 flex-col items-center gap-3 rounded-2xl py-4 text-ink-600 hover:text-ink-950 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-500"
        >
          <ChevronsRight className="size-4" aria-hidden="true" />
          <span className="board-count">{total}</span>
          <span id={`stage-${status}`} className="text-sm font-semibold [writing-mode:vertical-rl]">
            {stage.label}
          </span>
        </button>
      ) : (
        <>
          <header className="board-header">
            <div className="min-w-0 flex-1">
              <h2 id={`stage-${status}`} className="board-title">
                <span className={cn("size-2 shrink-0 rounded-full", stage.dot)} aria-hidden="true" />
                {stage.label}
              </h2>
              <p className="mt-1 truncate text-[11px] text-ink-500">{stage.hint}</p>
            </div>
            <span className="board-count">{total}</span>
            {onFold ? (
              <button type="button" onClick={onFold} aria-label={`Close ${stage.label}`} className="grid size-7 place-items-center rounded-lg text-ink-500 hover:bg-ink-950/[0.05] hover:text-ink-950">
                <ChevronsLeft className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </header>
          <ul className="board-list">
            {items.map((application) => (
              <li
                key={application.id}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", application.name);
                  onDragStart(application.id);
                }}
                onDragEnd={onDragEnd}
                className="cursor-grab active:cursor-grabbing"
              >
                <ApplicantCard
                  application={application}
                  href={openHref[application.id] ?? `/admin/hiring/applicants?open=${application.id}`}
                  received={received[application.id] ?? ""}
                  dragging={draggingId === application.id}
                />
              </li>
            ))}
            {items.length === 0 ? (
              <li
                className={cn(
                  "flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-10 text-center transition-colors duration-200",
                  over ? "border-teal-400/60 bg-teal-400/[0.06]" : "border-ink-950/10",
                )}
              >
                <span className="grid size-10 place-items-center rounded-full bg-ink-950/[0.04] text-ink-400 ring-1 ring-ink-950/[0.06]">
                  <UserRound className="size-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-ink-600">No one here yet</span>
                <span className="text-[11px] text-ink-400">Drag an applicant in</span>
              </li>
            ) : null}
          </ul>
          {total > items.length ? (
            <Link
              href={viewAllHref}
              className="m-2.5 mt-0 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-accent-700 transition-colors hover:bg-ink-950/[0.05]"
            >
              View all {total} <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </>
      )}
    </section>
  );
}
