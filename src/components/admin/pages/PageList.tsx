"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { filterPages } from "@/lib/page-filters";
import { plural } from "@/lib/text";
import type { PageFilter, PageListProps } from "@/types/admin";
import { PageCard } from "./PageCard";
import { PageFilters } from "./PageFilters";

/** The website's pages, searchable and filterable by state, one row each. */
export function PageList({ pages }: PageListProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<PageFilter>("all");
  const shown = filterPages(pages, query, filter);

  return (
    <section aria-labelledby="page-list-title">
      <h2 id="page-list-title" className="sr-only">
        Website pages
      </h2>
      <PageFilters query={query} onQueryChange={setQuery} filter={filter} onFilterChange={setFilter} />
      <p className="sr-only" aria-live="polite">
        {plural(shown.length, "page")} shown
      </p>

      {shown.length ? (
        <ul className="mt-4 grid gap-3">
          {shown.map((page) => (
            <li key={page.key}>
              <PageCard page={page} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 rounded-card bg-card ring-1 ring-line ring-inset">
          <EmptyState
            title="No pages match"
            description="Try a different search, or show every page."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
              >
                Clear filters
              </Button>
            }
          />
        </div>
      )}
    </section>
  );
}
