import { Search, X } from "lucide-react";
import type { NavFilterProps } from "@/types/admin";

/** The box at the top of the sidebar that narrows its links as you type. Enter opens the first match; Escape clears it. */
export function NavFilter({ value, onChange, onSubmit }: NavFilterProps) {
  return (
    <div role="search" className="relative collapsed:hidden">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-500" aria-hidden="true" />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onSubmit();
          } else if (event.key === "Escape" && value) {
            event.preventDefault();
            onChange("");
          }
        }}
        aria-label="Find a section"
        placeholder="Find a section…"
        autoComplete="off"
        spellCheck={false}
        className="h-9 w-full rounded-xl border border-white/[0.06] bg-white/[0.03] pr-8 pl-8.5 text-[13px] text-slate-100 transition-[border-color,background-color] duration-150 placeholder:text-slate-500 hover:border-white/10 focus:border-teal-400/50 focus:bg-white/[0.05] focus:outline-none"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear"
          className="absolute top-1/2 right-1.5 grid size-6 -translate-y-1/2 place-items-center rounded-md text-slate-500 transition-colors duration-150 hover:bg-white/[0.06] hover:text-slate-200"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
