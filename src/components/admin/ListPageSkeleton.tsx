/** Shown the moment a list page's link is clicked, while its rows load: the page header, then a table. */
export function ListPageSkeleton() {
  return (
    <div className="animate-pulse space-y-8" role="status" aria-label="Loading">
      <div className="space-y-2.5">
        <div className="h-8 w-56 rounded-lg bg-ink-200/70" />
        <div className="h-4 w-80 max-w-full rounded-md bg-ink-200/50" />
      </div>
      <div className="overflow-hidden rounded-card border border-line bg-card shadow-soft">
        <div className="h-12 border-b border-line bg-ink-50/80" />
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-0">
            <div className="h-4 w-1/3 rounded-md bg-ink-100" />
            <div className="h-4 w-20 rounded-full bg-ink-100" />
            <div className="ml-auto h-4 w-24 rounded-md bg-ink-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
