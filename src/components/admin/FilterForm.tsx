"use client";

import { Loader2, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useLiveFilters } from "@/hooks/useLiveFilters";
import { buttonClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { FilterFormProps } from "@/types/admin";

/**
 * A list's search and filters. Results follow every change, and the address follows too, so a filtered view can still
 * be shared. Reset appears once something is filtered; leave out
 * `resetHref` where there is nothing to go back to.
 */
export function FilterForm({ action, values, label, active = false, resetHref, className, children }: FilterFormProps) {
  const { pending, version, onChange, onSubmit, onReset } = useLiveFilters(action, values);
  const Icon = pending ? Loader2 : RotateCcw;
  return (
    <form
      key={version}
      action={action}
      role="search"
      aria-label={label}
      aria-busy={pending}
      onChange={onChange}
      onSubmit={onSubmit}
      className={cn("grid gap-3 rounded-2xl bg-card p-4 shadow-soft ring-1 ring-line", className)}
    >
      {children}
      {resetHref ? (
        <div className={cn("flex items-end", !active && !pending && "max-lg:hidden lg:invisible")}>
          <Link href={resetHref} scroll={false} onClick={onReset} className={buttonClasses("ghost", "md")}>
            <Icon className={cn(pending && "animate-spin")} aria-hidden="true" /> Reset
          </Link>
        </div>
      ) : null}
      {/* Lets Enter search at once. */}
      <button type="submit" hidden />
      <span className="sr-only" role="status">
        {pending ? "Updating the list" : ""}
      </span>
    </form>
  );
}
