import type { PagesHeaderProps } from "@/types/admin";

/** The Pages screen's hero panel: icon, title, what the screen is for, its actions, and the summary below. */
export function PagesHeader({ title, description, icon: Icon, actions, children }: PagesHeaderProps) {
  return (
    <header className="relative isolate mb-6 overflow-hidden rounded-panel bg-card p-5 shadow-soft ring-1 ring-line ring-inset sm:p-7">
      <span className="pointer-events-none absolute -top-36 -right-24 -z-10 size-96 rounded-full bg-accent-400/15 blur-3xl" aria-hidden="true" />

      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <span
          className="grid size-14 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-accent-300 to-accent-500 text-on-accent shadow-glow"
          aria-hidden="true"
        >
          <Icon className="size-7" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl leading-tight tracking-[-0.02em] sm:text-[28px]">{title}</h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-500">{description}</p>
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>

      {children ? <div className="mt-6">{children}</div> : null}
    </header>
  );
}
