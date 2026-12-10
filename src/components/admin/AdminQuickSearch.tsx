"use client";

import { CornerDownLeft, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { adminIcons } from "@/components/admin/admin-icons";
import { cn } from "@/lib/utils";
import type { AdminQuickSearchProps } from "@/types/admin";

const LIMIT = 8;
const noSubscribe = () => () => {};
const isMac = () => /mac|iphone|ipad/i.test(navigator.userAgent);

/** "Jump to…" search in the top bar: type part of a section's name, pick it, go. Ctrl/⌘ K focuses it. */
export function AdminQuickSearch({ items }: AdminQuickSearchProps) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const mac = useSyncExternalStore(noSubscribe, isMac, () => false);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (q ? items.filter((item) => `${item.label} ${item.group}`.toLowerCase().includes(q)) : items).slice(0, LIMIT);
  }, [items, query]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    input.current?.blur();
    router.push(href);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (results.length ? (i + step + results.length) % results.length : 0));
    } else if (event.key === "Enter" && open && results[active]) {
      event.preventDefault();
      go(results[active].href);
    } else if (event.key === "Escape") {
      setOpen(false);
      input.current?.blur();
    }
  };

  const showList = open && results.length > 0;

  return (
    <div className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-label="Jump to a section"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList ? `${listId}-${active}` : undefined}
        placeholder="Jump to a section…"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className="h-11 w-full rounded-full border border-line bg-card pr-20 pl-11 text-sm text-ink-900 shadow-soft transition-[border-color,box-shadow] duration-150 placeholder:text-ink-400 hover:border-ink-200 focus:border-accent-300 focus:shadow-[0_0_0_4px_rgb(124_77_255/0.12)] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-md border border-line bg-ink-50 px-1.5 py-0.5 font-sans text-[11px] font-medium text-ink-500">
        {mac ? "⌘" : "Ctrl"} K
      </kbd>
      {showList ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Sections"
          className="absolute inset-x-0 top-full z-30 mt-2 animate-fade-in overflow-hidden rounded-2xl border border-line bg-card p-1.5 shadow-lift"
        >
          {results.map((item, i) => {
            const Icon = adminIcons[item.icon];
            return (
              <li
                key={item.href}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                // Keep focus in the input so the list doesn't close before the click lands.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => go(item.href)}
                onMouseMove={() => setActive(i)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors duration-100",
                  i === active ? "bg-accent-50 text-ink-950" : "text-ink-700",
                )}
              >
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-lg",
                    i === active ? "bg-accent-400 text-on-accent" : "bg-ink-50 text-ink-500",
                  )}
                  aria-hidden="true"
                >
                  <Icon className="size-4" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">{item.label}</span>
                <span className="text-xs text-ink-400">{item.group}</span>
                {i === active ? <CornerDownLeft className="size-3.5 text-ink-400" aria-hidden="true" /> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
