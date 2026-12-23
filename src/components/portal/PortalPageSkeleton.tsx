/**
 * Shown while a portal page reads the session and its data: a heading and a card of rows. Each part of the portal
 * re-exports it as its loading.tsx, so a move inside that part (another project, a filter) shows it at once too.
 */
export function PortalPageSkeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-lg bg-ink-100" />
        <div className="h-4 w-80 max-w-full rounded bg-ink-100/70" />
      </div>
      <div className="divide-y divide-line rounded-card bg-card ring-1 ring-line ring-inset">
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="flex items-center gap-4 px-5 py-5">
            <div className="h-4 flex-1 rounded bg-ink-100" />
            <div className="h-6 w-24 rounded-full bg-ink-100/70" />
          </div>
        ))}
      </div>
    </div>
  );
}
