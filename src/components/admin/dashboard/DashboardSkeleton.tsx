/** Shown the moment the dashboard link is clicked, while its numbers load: the hero, the stat tiles, then two panels. */
export function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-6" role="status" aria-label="Loading">
      <div className="h-44 rounded-panel bg-card shadow-soft ring-1 ring-line" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-32 rounded-card bg-card shadow-soft ring-1 ring-line" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="h-80 rounded-card bg-card shadow-soft ring-1 ring-line" />
        <div className="h-80 rounded-card bg-card shadow-soft ring-1 ring-line" />
      </div>
    </div>
  );
}
