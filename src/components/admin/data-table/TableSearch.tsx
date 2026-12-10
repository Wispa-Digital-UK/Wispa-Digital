"use client";

import { Search, X } from "lucide-react";
import type { TableSearchProps } from "@/types/admin";

/** The toolbar's search box, with a clear button once something is typed. */
export function TableSearch({ value, onChange, placeholder, label }: TableSearchProps) {
  return (
    <div className="relative w-full sm:w-72">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="h-9 w-full rounded-lg border border-line bg-card pr-9 pl-9 text-sm text-ink-950 shadow-xs transition-colors duration-150 placeholder:text-ink-400 hover:border-ink-300 focus:border-accent-500 focus:ring-3 focus:ring-accent-500/15 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute top-1/2 right-1.5 grid size-6 -translate-y-1/2 place-items-center rounded-md text-ink-400 transition-colors duration-150 hover:bg-ink-100 hover:text-ink-900"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
