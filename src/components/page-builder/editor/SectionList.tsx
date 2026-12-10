"use client";

import { Settings2 } from "lucide-react";
import { useState } from "react";
import { addableSections } from "@/lib/page-builder";
import { cn } from "@/lib/utils";
import type { SectionListProps } from "@/types/editor";
import { AddSectionMenu } from "./AddSectionMenu";
import { SectionListItem } from "./SectionListItem";

/** Left panel: page settings, the page's sections in order (drag to reorder), and "Add section". */
export function SectionList({ pageKey, sections, selection, invalidIds, onSelect, onToggleHidden, onMove, onAdd }: SectionListProps) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [drop, setDrop] = useState<{ id: string; edge: "before" | "after" } | null>(null);

  const finish = () => {
    if (dragId && drop && dragId !== drop.id) {
      const from = sections.findIndex((s) => s.id === dragId);
      let to = sections.findIndex((s) => s.id === drop.id) + (drop.edge === "after" ? 1 : 0);
      if (from < to) to -= 1;
      if (from !== to) onMove(dragId, to);
    }
    setDragId(null);
    setDrop(null);
  };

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
          Page settings
        </button>
      </div>
      <div className="flex items-baseline justify-between px-4 pt-4 pb-2">
        <h2 className="text-[11px] font-semibold tracking-wider text-ink-400 uppercase">Sections</h2>
        <span className="text-[11px] text-ink-400 tabular-nums">{sections.length}</span>
      </div>
      <ol
        className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2"
        aria-label="Sections, in page order. Drag to reorder."
        onDrop={(event) => {
          event.preventDefault();
          finish();
        }}
      >
        {sections.map((section, index) => (
          <SectionListItem
            key={section.id}
            section={section}
            index={index}
            selected={selection?.kind === "section" && selection.id === section.id}
            invalid={invalidIds.has(section.id)}
            dropEdge={dragId && drop?.id === section.id && dragId !== section.id ? drop.edge : null}
            onSelect={() => onSelect({ kind: "section", id: section.id })}
            onToggleHidden={() => onToggleHidden(section.id)}
            onDragStart={() => setDragId(section.id)}
            onDragOver={(edge) => setDrop({ id: section.id, edge })}
            onDragEnd={finish}
          />
        ))}
      </ol>
      <div className="border-t border-ink-100 p-2">
        <AddSectionMenu types={addableSections(pageKey, sections)} onAdd={onAdd} />
      </div>
    </div>
  );
}
