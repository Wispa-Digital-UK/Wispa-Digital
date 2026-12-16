"use client";

import { CornerDownLeft, LoaderCircle, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { searchRecordsAction } from "@/app/admin/actions";
import { adminIcons } from "@/components/admin/admin-icons";
import { cn } from "@/lib/utils";
import type { AdminQuickSearchProps, QuickSearchItem, RecordSearch } from "@/types/admin";

/** Sections shown at most; records add up to four of each kind below them. */
const LIMIT = 6;
/** Typing pause before records are searched. */
const DEBOUNCE_MS = 250;
const noSubscribe = () => () => {};
const isMac = () => /mac|iphone|ipad/i.test(navigator.userAgent);

/**
 * The top bar's search: type part of a section's name to jump there, or two letters or more to find
 * leads, clients, enquiries, applicants, posts and jobs by name. Ctrl/⌘ K focuses it.
 */
export function AdminQuickSearch({ items }: AdminQuickSearchProps) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [records, setRecords] = useState<RecordSearch>({ term: "", items: [] });
  const mac = useSyncExternalStore(noSubscribe, isMac, () => false);
  const term = query.trim();

  useEffect(() => {
    if (term.length < 2) return;
    let live = true;
    const timer = window.setTimeout(() => {
      searchRecordsAction(term).then(
        (found) => {
          if (live) setRecords({ term, items: found });
        },
        () => {
          if (live) setRecords({ term, items: [] });
        },
      );
    }, DEBOUNCE_MS);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [term]);

  const searching = term.length >= 2 && records.term !== term;
  const results = useMemo<QuickSearchItem[]>(() => {
    const q = term.toLowerCase();
    const sections = (q ? items.filter((item) => `${item.label} ${item.group}`.toLowerCase().includes(q)) : items).slice(0, LIMIT);
    return records.term === term && term.length >= 2 ? [...sections, ...records.items] : sections;
  }, [items, records, term]);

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
        aria-label="Search records or jump to a section"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList ? `${listId}-${active}` : undefined}
        placeholder="Search or jump to…"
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
      {searching ? (
        <LoaderCircle className="pointer-events-none absolute top-1/2 right-16 size-4 -translate-y-1/2 animate-spin text-ink-400" aria-label="Searching" />
      ) : null}
      <kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-md border border-line bg-ink-50 px-1.5 py-0.5 font-sans text-[11px] font-medium text-ink-500">
        {mac ? "⌘" : "Ctrl"} K
      </kbd>
      {showList ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Results"
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-[min(480px,70vh)] animate-fade-in overflow-y-auto overscroll-contain rounded-2xl border border-line bg-card p-1.5 shadow-lift"
        >
          {results.map((item, i) => {
            const Icon = adminIcons[item.icon];
            return (
              <li
                key={`${item.group}:${item.href}`}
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
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{item.label}</span>
                  {item.detail ? <span className="block truncate text-xs text-ink-500">{item.detail}</span> : null}
                </span>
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
