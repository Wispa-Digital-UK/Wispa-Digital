/** Holds the document's place while it loads. */
export function DocumentSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-5">
      <div className="h-6 w-40 animate-pulse rounded-lg bg-slate-200" />
      <div className="h-[640px] animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
    </div>
  );
}
