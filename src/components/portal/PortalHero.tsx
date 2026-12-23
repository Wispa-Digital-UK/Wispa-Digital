import type { PortalHeroProps } from "@/types/portal";

/**
 * A portal page's banner, in the site's dark hero with a teal glow: the page's name, a title that says where things
 * stand, a line about it and its buttons. On the right, the page's icon in a glowing tile (or `visual`); under it,
 * `children` for counts or a meter.
 */
export function PortalHero({ icon: Icon, eyebrow, title, description, actions, visual, children }: PortalHeroProps) {
  return (
    <section className="bg-hero relative isolate overflow-hidden rounded-panel border border-white/[0.07] px-6 py-7 shadow-raised sm:px-8">
      <span className="bg-grid pointer-events-none absolute inset-0 -z-10 opacity-60" aria-hidden="true" />
      <span className="pointer-events-none absolute -top-24 -left-16 -z-10 size-64 rounded-full bg-teal-400/10 blur-3xl" aria-hidden="true" />
      <div className="flex flex-wrap-reverse items-center justify-between gap-6">
        <div className="max-w-2xl min-w-64 flex-1">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1 text-[11px] font-semibold tracking-[0.1em] text-teal-200 uppercase ring-1 ring-white/10 ring-inset">
            <Icon className="size-3.5" aria-hidden="true" /> {eyebrow}
          </p>
          <h1 className="mt-4 font-display text-[26px] leading-tight font-semibold tracking-tight text-white sm:text-[32px]">{title}</h1>
          {description ? <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">{description}</p> : null}
          {actions ? <div className="mt-5 flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
        {visual ?? (
          <span className="relative hidden size-28 shrink-0 place-items-center sm:grid" aria-hidden="true">
            <span className="absolute inset-2 rounded-[30px] bg-teal-400/20 blur-2xl" />
            <span className="relative grid size-24 place-items-center rounded-[28px] bg-white/[0.05] shadow-glow ring-1 ring-white/10 backdrop-blur">
              <Icon className="size-10 text-teal-300" strokeWidth={1.5} />
            </span>
          </span>
        )}
      </div>
      {children ? <div className="mt-7">{children}</div> : null}
    </section>
  );
}
