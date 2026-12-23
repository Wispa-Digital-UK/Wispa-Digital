"use client";

import { Loader2, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import type { DocumentFiltersProps } from "@/types/portal";

/** Search the files by name and narrow them to one project. The page updates as they type, keeping the kind of file open. */
export function DocumentFilters({ q, project, category, projects }: DocumentFiltersProps) {
  const router = useRouter();
  const [text, setText] = useState(q);
  // The search this box last asked for, and the one the page last showed: a search the page shows that this box didn't
  // ask for (Clear filters, the back button) replaces what's typed.
  const [asked, setAsked] = useState(q);
  const [shown, setShown] = useState(q);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  if (q !== shown) {
    setShown(q);
    if (q !== asked) {
      setText(q);
      setAsked(q);
    }
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  const show = (search: string, pick: string) => {
    clearTimeout(timer.current);
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    setAsked(search.trim());
    if (search.trim()) params.set("q", search.trim());
    if (pick) params.set("project", pick);
    startTransition(() => router.replace(`/portal/documents${params.size ? `?${params}` : ""}`, { scroll: false }));
  };

  return (
    <form
      role="search"
      className="flex flex-col gap-3 sm:flex-row"
      onSubmit={(event) => {
        event.preventDefault();
        show(text, project);
      }}
    >
      <label className="relative flex-1">
        <span className="sr-only">Search your files</span>
        {pending ? (
          <Loader2 className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 animate-spin text-ink-400" aria-hidden="true" />
        ) : (
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
        )}
        <Input
          type="search"
          value={text}
          placeholder="Search by name…"
          className="pl-9"
          maxLength={100}
          onChange={(event) => {
            const value = event.target.value;
            setText(value);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => show(value, project), 300);
          }}
        />
      </label>
      {projects.length > 1 ? (
        <label className="sm:w-64">
          <span className="sr-only">Project</span>
          <Select value={project} onChange={(event) => show(text, event.target.value)}>
            <option value="">All projects</option>
            {projects.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </label>
      ) : null}
    </form>
  );
}
