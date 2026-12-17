"use client";

import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TableSearchProps } from "@/types/admin";

/** The toolbar's search box, with a clear button once something is typed. */
export function TableSearch({ value, onChange, placeholder, label, className }: TableSearchProps) {
  return (
    <div className={cn("relative w-full sm:w-72", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="h-10 w-full rounded-full border border-line bg-ink-50 pr-9 pl-10 text-sm text-ink-950 transition-[background-color,border-color,box-shadow] duration-200 placeholder:text-ink-400 hover:border-ink-300 focus:border-accent-500 focus:bg-card focus:ring-4 focus:ring-accent-500/15 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-ink-400 transition-colors duration-150 hover:bg-ink-100 hover:text-ink-900"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
