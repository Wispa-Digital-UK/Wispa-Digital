import { flushCardClasses } from "@/lib/ui-classes";

/** Shown under the SEO tabs the moment a tab is clicked, while its data loads. */
export function SeoTabSkeleton() {
  return (
    <div className="grid animate-pulse gap-6 lg:grid-cols-[minmax(0,1fr)_380px]" role="status" aria-label="Loading">
      <div className={flushCardClasses}>
        <div className="flex items-center gap-4 border-b border-line px-5 py-5">
          <div className="size-14 rounded-full bg-ink-100" />
          <div className="space-y-2">
            <div className="h-4 w-40 rounded-md bg-ink-200/70" />
            <div className="h-3 w-64 max-w-full rounded-md bg-ink-100" />
          </div>
        </div>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-0">
            <div className="size-2 rounded-full bg-ink-200" />
            <div className="h-4 w-1/3 rounded-md bg-ink-100" />
            <div className="ml-auto h-4 w-24 rounded-md bg-ink-100" />
          </div>
        ))}
      </div>
      <div className="grid content-start gap-6">
        <div className="h-44 rounded-3xl bg-card shadow-soft ring-1 ring-line" />
        <div className="h-28 rounded-3xl bg-card shadow-soft ring-1 ring-line" />
      </div>
    </div>
  );
}
