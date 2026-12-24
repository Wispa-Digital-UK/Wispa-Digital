/** The editor's outline while its document loads. */
export function EditorSkeleton() {
  return (
    <div className="flex h-dvh flex-col bg-ink-50" role="status" aria-label="Loading the editor">
      <div className="h-14 shrink-0 border-b border-ink-200 bg-card" />
      <div className="flex min-h-0 flex-1">
        <div className="w-68 shrink-0 space-y-2 border-r border-ink-200 bg-card p-3 max-lg:hidden">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="h-10 animate-pulse rounded-lg bg-ink-100" />
          ))}
        </div>
        <div className="flex-1 p-6">
          <div className="h-full animate-pulse rounded-lg bg-ink-200/60" />
        </div>
        <div className="w-[380px] shrink-0 border-l border-ink-200 bg-card max-lg:hidden" />
      </div>
    </div>
  );
}
