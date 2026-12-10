"use client";

import { CircleAlert, Eye, EyeOff, GripVertical } from "lucide-react";
import { sectionDefinition } from "@/lib/page-builder";
import { cn } from "@/lib/utils";
import type { SectionListItemProps } from "@/types/editor";
import { sectionIcons } from "./sectionIcons";

/** One row in the sections list: drag handle, icon, name, visibility. */
export function SectionListItem({ section, index, selected, invalid, dropEdge, onSelect, onToggleHidden, onDragStart, onDragOver, onDragEnd }: SectionListItemProps) {
  const definition = sectionDefinition(section.type);
  const Icon = sectionIcons[definition.icon];

  return (
    <li
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", section.id);
        onDragStart();
      }}
      onDragOver={(event) => {
        event.preventDefault();
        const box = event.currentTarget.getBoundingClientRect();
        onDragOver(event.clientY < box.top + box.height / 2 ? "before" : "after");
      }}
      onDragEnd={onDragEnd}
      className={cn(
        "group relative before:pointer-events-none before:absolute before:inset-x-2 before:h-0.5 before:rounded-full before:bg-accent-500 before:opacity-0",
        dropEdge === "before" && "before:-top-px before:opacity-100",
        dropEdge === "after" && "before:-bottom-px before:opacity-100",
      )}
    >
      <div
        className={cn(
          "flex h-10 items-center gap-1 rounded-lg pr-1 pl-0.5 transition-colors duration-150",
          selected ? "bg-accent-50 text-accent-700 ring-1 ring-accent-200" : "text-ink-700 hover:bg-ink-50",
          section.hidden && !selected && "text-ink-400",
        )}
      >
        <span className="grid h-full w-5 cursor-grab place-items-center text-ink-300 opacity-0 group-hover:opacity-100 active:cursor-grabbing" aria-hidden="true">
          <GripVertical className="size-3.5" />
        </span>
        <button
          type="button"
          onClick={onSelect}
          aria-current={selected ? "true" : undefined}
          className="flex h-full min-w-0 flex-1 items-center gap-2.5 text-left text-[13px] font-medium"
        >
          <Icon className={cn("size-4 shrink-0", selected ? "text-accent-600" : "text-ink-400")} aria-hidden="true" />
          <span className={cn("truncate", section.hidden && "line-through decoration-ink-300")}>{definition.label}</span>
          <span className="sr-only">, section {index + 1}</span>
          {invalid ? <CircleAlert className="size-3.5 shrink-0 text-danger-600" aria-label="Has errors" /> : null}
        </button>
        <button
          type="button"
          onClick={onToggleHidden}
          aria-label={section.hidden ? `Show ${definition.label}` : `Hide ${definition.label}`}
          title={section.hidden ? "Show section" : "Hide section"}
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded-md text-ink-400 transition hover:bg-card hover:text-ink-900 hover:shadow-sm [&_svg]:size-3.5",
            !section.hidden && "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
          )}
        >
          {section.hidden ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </li>
  );
}
