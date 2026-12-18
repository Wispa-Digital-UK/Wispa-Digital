import { ArrowRight, Inbox } from "lucide-react";
import Link from "next/link";
import { LeadCard } from "@/components/admin/crm/LeadCard";
import { leadStages } from "@/config/crm";
import { cn, formatMoney } from "@/lib/utils";
import type { LeadColumnProps } from "@/types/admin";

/** One sales stage on the board: its name, count and value, and its cards underneath. Cards can be dropped on it. */
export function LeadColumn({
  stage,
  items,
  total,
  value,
  over,
  draggingId,
  draggable,
  openHref,
  meta,
  quick,
  onEmail,
  viewAllHref,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragStart,
  onDragEnd,
}: LeadColumnProps) {
  const config = leadStages[stage];
  return (
    <section
      aria-labelledby={`lead-stage-${stage}`}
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
        "relative isolate flex max-h-[calc(100dvh-17rem)] min-h-[440px] flex-col overflow-hidden rounded-2xl border border-ink-950/[0.07] bg-ink-950/[0.02] transition-[border-color,background-color,box-shadow] duration-200",
        over && "border-teal-400/60 bg-teal-400/[0.05] shadow-[0_0_0_4px_rgb(45_212_191/0.12)]",
      )}
    >
      <div className={cn("pointer-events-none absolute inset-x-0 top-0 -z-10 h-32 bg-linear-to-b to-transparent", config.tint)} aria-hidden="true" />
      <span className={cn("pointer-events-none absolute inset-x-8 top-0 h-px", config.dot)} aria-hidden="true" />
      <header className="flex items-start gap-3 px-4 pt-4 pb-3">
        <div className="min-w-0 flex-1">
          <h2 id={`lead-stage-${stage}`} className="flex items-center gap-2 text-sm font-semibold text-ink-950">
            <span className={cn("size-2 shrink-0 rounded-full", config.dot)} aria-hidden="true" />
            {config.label}
          </h2>
          <p className="mt-1 truncate text-[11px] text-ink-500">
            {value ? <span className="font-semibold text-ink-700 tabular-nums">{formatMoney(value)}</span> : config.hint}
          </p>
        </div>
        <span className="grid h-6 min-w-6 place-items-center rounded-lg bg-ink-950/[0.06] px-1.5 text-xs font-semibold text-ink-800 tabular-nums ring-1 ring-ink-950/[0.06] ring-inset">
          {total}
        </span>
      </header>
      <ul className="flex flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain px-2.5 pb-2.5">
        {items.map((lead) => (
          <li
            key={lead.id}
            draggable={draggable}
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", lead.name);
              onDragStart(lead.id);
            }}
            onDragEnd={onDragEnd}
            className={draggable ? "cursor-grab active:cursor-grabbing" : undefined}
          >
            <LeadCard
              lead={lead}
              href={openHref[lead.id] ?? `/admin/leads?open=${lead.id}`}
              meta={meta[lead.id]}
              dragging={draggingId === lead.id}
              quick={quick}
              onEmail={onEmail}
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
              <Inbox className="size-4" aria-hidden="true" />
            </span>
            <span className="text-xs font-medium text-ink-600">No leads here</span>
            {draggable ? <span className="text-[11px] text-ink-400">Drag a lead in</span> : null}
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
    </section>
  );
}
