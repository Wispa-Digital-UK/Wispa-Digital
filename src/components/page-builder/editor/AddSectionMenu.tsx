"use client";

import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { sectionDefinition } from "@/lib/page-builder";
import type { AddSectionMenuProps } from "@/types/editor";
import { sectionIcons } from "./sectionIcons";

/** "Add section": the section types this page allows and doesn't hold yet. */
export function AddSectionMenu({ types, onAdd }: AddSectionMenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={!types.length}
        aria-expanded={open}
        className="flex h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-accent-700 transition-colors hover:bg-accent-50 disabled:cursor-not-allowed disabled:text-ink-400 disabled:hover:bg-transparent"
      >
        <span className="grid size-5 place-items-center rounded-full bg-accent-400 text-on-accent">
          <Plus className="size-3.5" aria-hidden="true" />
        </span>
        {types.length ? "Add section" : "Every section is on the page"}
      </button>
      {open ? (
        <div className="absolute inset-x-0 bottom-full z-20 mb-2 max-h-[60vh] animate-fade-in overflow-y-auto rounded-xl border border-ink-200 bg-card p-1.5 shadow-lift">
          <p className="px-2.5 pt-1.5 pb-2 text-[11px] font-semibold tracking-wider text-ink-400 uppercase">Sections</p>
          <ul>
            {types.map((type) => {
              const definition = sectionDefinition(type);
              const Icon = sectionIcons[definition.icon];
              return (
                <li key={type}>
                  <button
                    type="button"
                    onClick={() => {
                      onAdd(type);
                      setOpen(false);
                    }}
                    className="flex w-full items-start gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-ink-50"
                  >
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md border border-ink-200 bg-ink-50 text-ink-500">
                      <Icon className="size-3.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-ink-900">{definition.label}</span>
                      <span className="block text-xs leading-snug text-ink-500">{definition.description}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
