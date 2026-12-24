import { Search } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { hiringPaths } from "@/lib/hiring-links";
import { buttonClasses } from "@/lib/ui-classes";
import type { DocumentSearchBarProps } from "@/types/hiring";

/** Searches every folder you can see, by name, candidate, job or tag. */
export function DocumentSearchBar({ q, tag, tags, resetHref }: DocumentSearchBarProps) {
  return (
    <form action={hiringPaths.documents} role="search" aria-label="Search documents" className="grid gap-3 rounded-2xl bg-card p-4 shadow-soft ring-1 ring-line sm:grid-cols-[minmax(0,1fr)_200px_auto]">
      <div className="relative">
        <label htmlFor="document-search" className="sr-only">
          Search
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
        <Input id="document-search" name="q" type="search" defaultValue={q} placeholder="File, candidate, job or tag" className="pl-9" />
      </div>
      <div>
        <label htmlFor="document-tag" className="sr-only">
          Tag
        </label>
        <Select id="document-tag" name="tag" defaultValue={tag ?? ""}>
          <option value="">Any tag</option>
          {tags.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex gap-2">
        <button type="submit" className={buttonClasses("secondary", "md")}>
          Search
        </button>
        {q || tag ? (
          <Link href={resetHref} className={buttonClasses("ghost", "md")}>
            Clear
          </Link>
        ) : null}
      </div>
    </form>
  );
}
