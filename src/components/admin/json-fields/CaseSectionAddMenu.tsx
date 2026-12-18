"use client";

import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { caseSectionDefinitions } from "@/config/case-sections";
import { caseSectionTypes } from "@/lib/case-sections";
import type { CaseSectionAddMenuProps } from "@/types/admin";

/** "Add chapter": a menu of the chapter types, each with a line on what it shows. */
export function CaseSectionAddMenu({ disabled, onAdd }: CaseSectionAddMenuProps) {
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
    <div ref={root} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={disabled}
        aria-expanded={open}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-ink-200 bg-card px-3 text-[13px] font-medium text-ink-800 transition-colors hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus className="size-4" aria-hidden="true" />
        {disabled ? "Chapter limit reached" : "Add chapter"}
      </button>
      {open ? (
        <div className="absolute bottom-full left-0 z-20 mb-2 w-[min(360px,80vw)] animate-fade-in rounded-xl border border-ink-200 bg-card p-1.5 shadow-lift">
          <p className="px-2.5 pt-1.5 pb-2 text-[11px] font-semibold tracking-wider text-ink-400 uppercase">Chapter types</p>
          <ul>
            {caseSectionTypes.map((type) => (
              <li key={type}>
                <button
                  type="button"
                  onClick={() => {
                    onAdd(type);
                    setOpen(false);
                  }}
                  className="w-full rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-ink-50"
                >
                  <span className="block text-[13px] font-medium text-ink-900">{caseSectionDefinitions[type].label}</span>
                  <span className="block text-xs leading-snug text-ink-500">{caseSectionDefinitions[type].description}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
