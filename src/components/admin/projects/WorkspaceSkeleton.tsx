/** Shown while a project's workspace or another of its tabs loads: the header, the tab row and a card, where they'll be. */
export function WorkspaceSkeleton() {
  return (
    <div className="animate-pulse space-y-6" role="status" aria-label="Loading">
      <div className="space-y-2.5">
        <div className="h-4 w-24 rounded-md bg-ink-200/50" />
        <div className="h-8 w-72 max-w-full rounded-lg bg-ink-200/70" />
        <div className="h-4 w-96 max-w-full rounded-md bg-ink-200/50" />
      </div>
      <div className="flex gap-2 overflow-hidden border-b border-line pb-3">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-7 w-20 shrink-0 rounded-md bg-ink-100" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-64 rounded-card border border-line bg-card shadow-soft lg:col-span-2" />
        <div className="h-64 rounded-card border border-line bg-card shadow-soft" />
      </div>
    </div>
  );
}
