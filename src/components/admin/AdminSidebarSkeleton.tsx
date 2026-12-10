/** Placeholder nav rows while the sidebar reads the session. */
export function AdminSidebarSkeleton() {
  return (
    <div className="flex-1 animate-pulse space-y-6 px-5 pt-3 collapsed:px-4" aria-hidden="true">
      {[1, 4, 2, 3].map((rows, group) => (
        <div key={group} className="space-y-2">
          <div className="h-2.5 w-16 rounded-full bg-white/[0.06] collapsed:w-8" />
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="h-7 rounded-lg bg-white/[0.04]" />
          ))}
        </div>
      ))}
    </div>
  );
}
