/** Shown while a portal page reads the session and its data. */
export default function PortalLoading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-56 rounded-lg bg-ink-100" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((tile) => (
          <div key={tile} className="h-40 rounded-card bg-card ring-1 ring-line ring-inset" />
        ))}
      </div>
      <div className="h-72 rounded-card bg-card ring-1 ring-line ring-inset" />
    </div>
  );
}
