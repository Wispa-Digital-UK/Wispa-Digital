/**
 * Shown the moment an edit or "new" link is clicked, while the server loads the record: the page header,
 * then the editor's main column of field cards beside its sidebar (see EditorLayout).
 */
export function EditPageSkeleton() {
  return (
    <div className="animate-pulse" role="status" aria-label="Loading">
      <div className="mb-8 space-y-3">
        <div className="h-4 w-28 rounded-md bg-ink-200/50" />
        <div className="h-8 w-72 max-w-full rounded-lg bg-ink-200/70" />
        <div className="h-5 w-20 rounded-full bg-ink-200/50" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {[4, 2].map((fields, card) => (
            <div key={card} className="space-y-5 rounded-card border border-line bg-card p-6 shadow-soft">
              <div className="h-5 w-40 rounded-md bg-ink-100" />
              {Array.from({ length: fields }, (_, field) => (
                <div key={field} className="space-y-2">
                  <div className="h-3.5 w-24 rounded bg-ink-100" />
                  <div className="h-10 rounded-lg bg-ink-50 ring-1 ring-line ring-inset" />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="space-y-6">
          <div className="h-48 rounded-card border border-line bg-card shadow-soft" />
          <div className="h-32 rounded-card border border-line bg-card shadow-soft" />
        </div>
      </div>
    </div>
  );
}
