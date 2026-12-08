export default function AdminLoading() {
  return (
    <div className="animate-pulse space-y-6" role="status" aria-label="Loading">
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-md bg-ink-200/70" />
        <div className="h-4 w-80 rounded-md bg-ink-200/50" />
      </div>
      <div className="h-72 rounded-card border border-ink-200 bg-white" />
    </div>
  );
}
