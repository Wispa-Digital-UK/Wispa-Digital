"use client";

import { CornerDownLeft, LoaderCircle, RotateCw, Search, SearchX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { searchRecordsAction } from "@/app/admin/actions";
import { adminIcons } from "@/components/admin/admin-icons";
import { cn } from "@/lib/utils";
import type { AdminQuickSearchProps, QuickSearchGroup, QuickSearchItem, RecordSearch } from "@/types/admin";

/** Sections shown at most; records add up to five of each kind below them. */
const LIMIT = 6;
/** Typing pause before records are searched. */
const DEBOUNCE_MS = 250;
const noSubscribe = () => () => {};
const isMac = () => /mac|iphone|ipad/i.test(navigator.userAgent);
const idle: RecordSearch = { term: "", items: [], failed: false };

/**
 * The top bar's search: type part of a section's name to jump there, or two letters or more to find projects,
 * clients, leads, enquiries, applicants, posts and jobs (every word must match, in any order). Results are grouped
 * by kind; while records load, when nothing matches and when the search fails, the panel says so. Ctrl/⌘ K focuses it.
 */
export function AdminQuickSearch({ items }: AdminQuickSearchProps) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [records, setRecords] = useState<RecordSearch>(idle);
  const [attempt, setAttempt] = useState(0);
  const mac = useSyncExternalStore(noSubscribe, isMac, () => false);
  const term = query.trim();
  const wantsRecords = term.length >= 2;

  useEffect(() => {
    if (!wantsRecords) return;
    let live = true;
    const timer = window.setTimeout(() => {
      searchRecordsAction(term).then(
        (found) => {
          if (live) setRecords({ term, items: found, failed: false });
        },
        () => {
          if (live) setRecords({ term, items: [], failed: true });
        },
      );
    }, DEBOUNCE_MS);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [term, wantsRecords, attempt]);

  const settled = wantsRecords && records.term === term;
  const searching = wantsRecords && !settled;
  const failed = settled && records.failed;

  const groups = useMemo<QuickSearchGroup[]>(() => {
    const q = term.toLowerCase();
    const sections = (q ? items.filter((item) => `${item.label} ${item.group}`.toLowerCase().includes(q)) : items).slice(0, LIMIT);
    const found = records.term === term && term.length >= 2 ? records.items : [];
    const list: QuickSearchGroup[] = [];
    const add = (heading: string, item: QuickSearchItem) => {
      const group = list.find((entry) => entry.heading === heading);
      if (group) group.items.push(item);
      else list.push({ heading, items: [item] });
    };
    for (const item of sections) add(item.icon === "create" ? "Create" : "Go to", item);
    for (const item of found) add(item.group, item);
    return list;
  }, [items, records, term]);
  const results = groups.flatMap((group) => group.items);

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

  const retry = () => {
    setRecords(idle);
    setAttempt((count) => count + 1);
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
    } else if (event.key === "Enter" && failed) {
      event.preventDefault();
      retry();
    } else if (event.key === "Escape") {
      setOpen(false);
      input.current?.blur();
    }
  };

  const showList = open && results.length > 0;
  const showPanel = open && (results.length > 0 || term.length > 0);
  const nothing = settled && !failed && records.items.length === 0;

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
        <LoaderCircle className="pointer-events-none absolute top-1/2 right-16 size-4 -translate-y-1/2 animate-spin text-ink-400" aria-hidden="true" />
      ) : null}
      <kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-md border border-line bg-ink-50 px-1.5 py-0.5 font-sans text-[11px] font-medium text-ink-500">
        {mac ? "⌘" : "Ctrl"} K
      </kbd>
      {showPanel ? (
        // Keep focus in the input, so the panel doesn't close before a click lands.
        <div
          className="absolute inset-x-0 top-full z-30 mt-2 animate-fade-in overflow-hidden rounded-2xl border border-line bg-card shadow-lift"
          onMouseDown={(event) => event.preventDefault()}
        >
          {results.length ? (
            <ul id={listId} role="listbox" aria-label="Results" className="max-h-[min(480px,65vh)] overflow-y-auto overscroll-contain p-1.5">
              {groups.map((group, g) => (
                <li key={group.heading} role="presentation">
                  <p id={`${listId}-g${g}`} className="px-3 pt-2.5 pb-1 text-[11px] font-semibold tracking-[0.1em] text-ink-400 uppercase">
                    {group.heading}
                  </p>
                  <ul role="group" aria-labelledby={`${listId}-g${g}`}>
                    {group.items.map((item) => {
                      const i = results.indexOf(item);
                      const Icon = adminIcons[item.icon];
                      const record = group.heading !== "Go to" && group.heading !== "Create";
                      return (
                        <li
                          key={`${item.group}:${item.href}`}
                          id={`${listId}-${i}`}
                          role="option"
                          aria-selected={i === active}
                          onClick={() => go(item.href)}
                          onMouseMove={() => setActive(i)}
                          className={cn(
                            "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors duration-100",
                            i === active ? "bg-accent-50 text-ink-950" : "text-ink-700",
                          )}
                        >
                          <span
                            className={cn("grid size-8 shrink-0 place-items-center rounded-lg", i === active ? "bg-accent-400 text-on-accent" : "bg-ink-50 text-ink-500")}
                            aria-hidden="true"
                          >
                            <Icon className="size-4" strokeWidth={1.75} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">{item.label}</span>
                            {item.detail ? <span className="block truncate text-xs text-ink-500">{item.detail}</span> : null}
                          </span>
                          {record ? null : <span className="text-xs text-ink-400">{item.group}</span>}
                          {i === active ? <CornerDownLeft className="size-3.5 text-ink-400" aria-hidden="true" /> : null}
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ul>
          ) : null}
          <div role="status" aria-live="polite" className={cn("text-sm text-ink-500", (searching || failed || nothing || !wantsRecords) && "border-t border-line first:border-t-0")}>
            {searching ? (
              <p className="flex items-center gap-2 px-4 py-3">
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Searching projects, clients and more…
              </p>
            ) : failed ? (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 px-4 py-3 text-danger-600">
                Search isn’t working right now. Press Enter, or
                <button type="button" onClick={retry} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-medium text-accent-700 hover:bg-accent-50">
                  <RotateCw className="size-3.5" aria-hidden="true" /> try again
                </button>
              </p>
            ) : nothing ? (
              <p className="flex items-center gap-2 px-4 py-3">
                <SearchX className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  No {results.length ? "records" : "results"} for “{term}”. Try a name, company or email.
                </span>
              </p>
            ) : term.length === 1 && !results.length ? (
              <p className="px-4 py-3">Type one more letter to search records.</p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
