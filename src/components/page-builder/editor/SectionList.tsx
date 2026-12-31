"use client";

import { LayoutList, Settings2 } from "lucide-react";
import { DragNote } from "@/components/admin/DragNote";
import { useDragOrder } from "@/hooks/useDragOrder";
import { cn } from "@/lib/utils";
import type { SectionListProps } from "@/types/editor";
import { AddSectionMenu } from "./AddSectionMenu";
import { SectionListItem } from "./SectionListItem";

/** Left panel: the page's own settings, its sections in order (drag to reorder), and "Add section". */
export function SectionList<T extends string>(props: SectionListProps<T>) {
  const { settingsLabel, entries, options, starter, selection, invalidIds, onSelect, onToggleHidden, onMove, onAdd } = props;
  const { listRef, handle, note } = useDragOrder<HTMLOListElement>({
    onMove: (from, to) => onMove(entries[from].id, to),
    canMove: (index) => !entries[index]?.locked,
  });

  const pageSelected = selection?.kind === "page";

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-ink-100 p-2">
        <button
          type="button"
          onClick={() => onSelect({ kind: "page" })}
          aria-current={pageSelected ? "true" : undefined}
          className={cn(
            "flex h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors",
            pageSelected ? "bg-accent-50 text-accent-700 ring-1 ring-accent-200" : "text-ink-700 hover:bg-ink-50",
          )}
        >
          <Settings2 className={cn("size-4", pageSelected ? "text-accent-600" : "text-ink-400")} aria-hidden="true" />
          {settingsLabel}
        </button>
      </div>
      <div className="flex items-baseline justify-between px-4 pt-4 pb-2">
        <h2 className="text-[11px] font-semibold tracking-wider text-ink-400 uppercase">Sections</h2>
        <span className="text-[11px] text-ink-400 tabular-nums">{entries.length}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <ol ref={listRef} className="space-y-0.5 px-2 pb-2" aria-label="Sections, in page order">
          {entries.map((entry, index) => (
            <SectionListItem
              key={entry.id}
              entry={entry}
              index={index}
              selected={selection?.kind === "section" && selection.id === entry.id}
              invalid={invalidIds.has(entry.id)}
              handle={handle(index, entry.label)}
              onSelect={() => onSelect({ kind: "section", id: entry.id })}
              onToggleHidden={() => onToggleHidden(entry.id)}
            />
          ))}
        </ol>
        <DragNote {...note} />
      </div>
      {starter ? (
        <div className="p-2">
          <button
            type="button"
            onClick={starter.onUse}
            className="flex w-full items-start gap-3 rounded-xl border border-accent-200 bg-accent-50 p-3 text-left transition-colors hover:border-accent-400"
          >
            <LayoutList className="mt-0.5 size-4 shrink-0 text-accent-600" aria-hidden="true" />
            <span>
              <span className="block text-[13px] font-medium text-accent-700">{starter.label}</span>
              <span className="mt-0.5 block text-xs leading-snug text-ink-500">{starter.hint}</span>
            </span>
          </button>
        </div>
      ) : null}
      <div className="border-t border-ink-100 p-2">
        <AddSectionMenu options={options} onAdd={onAdd} />
      </div>
    </div>
  );
}
