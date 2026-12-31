/** Holds the backup card's place while it loads, so the rest of the page is there right away. */
export function DriveBackupSkeleton() {
  return (
    <div className="grid animate-pulse gap-4 rounded-card border border-line bg-card p-6 shadow-soft" role="status" aria-label="Loading the backup">
      <div className="h-5 w-48 rounded-md bg-ink-200/70" />
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-16 rounded-xl bg-ink-100" />
        ))}
      </div>
      <div className="h-24 rounded-xl bg-ink-100" />
    </div>
  );
}
