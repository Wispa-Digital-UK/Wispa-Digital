"use client";

import { Search } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { SeoListingRow } from "@/components/admin/seo/SeoListingRow";
import { Checkbox } from "@/components/ui/Checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { DESCRIPTION_RANGE, TITLE_RANGE } from "@/config/seo";
import { entryDescription, entryTitle, lengthStatus } from "@/lib/seo-score";
import type { SeoListingsProps } from "@/types/admin";

/** The bulk editor's list: filter by name or address, or show only listings that need work. */
export function SeoListings({ entries, titleTemplate }: SeoListingsProps) {
  const [search, setSearch] = useState("");
  const [needsWork, setNeedsWork] = useState(false);
  const term = useDeferredValue(search.trim().toLowerCase());

  const visible = entries.filter((entry) => {
    if (term && !`${entry.label} ${entry.path}`.toLowerCase().includes(term)) return false;
    if (!needsWork) return true;
    return (
      lengthStatus(entryTitle(entry, titleTemplate).length, TITLE_RANGE) !== "good" ||
      lengthStatus(entryDescription(entry).length, DESCRIPTION_RANGE) !== "good"
    );
  });

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
        <label className="relative min-w-52 flex-1">
          <span className="sr-only">Search pages and posts</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          <Input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name or address" className="h-9 pl-9" />
        </label>
        <label className="inline-flex items-center gap-2 text-[13px] text-ink-700">
          <Checkbox checked={needsWork} onChange={(event) => setNeedsWork(event.target.checked)} />
          Needs work only
        </label>
      </div>
      {visible.length ? (
        <ul className="divide-y divide-line">
          {visible.map((entry) => (
            <SeoListingRow key={`${entry.kind}-${entry.id}`} entry={entry} titleTemplate={titleTemplate} />
          ))}
        </ul>
      ) : (
        <EmptyState title="Nothing matches" description={needsWork ? "Every listing here is the right length." : "Try another name or address."} />
      )}
    </>
  );
}
