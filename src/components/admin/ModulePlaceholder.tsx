import { ArrowRight, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { adminIcons } from "@/components/admin/admin-icons";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import type { ModulePlaceholderProps } from "@/types/admin";

/** The page of a module that is planned but not built yet: what it will do, and where to go meanwhile. */
export function ModulePlaceholder({ plan }: ModulePlaceholderProps) {
  const Icon = adminIcons[plan.icon];
  return (
    <>
      <AdminPageHeader title={plan.title} description={plan.description} />
      <section className="relative overflow-hidden rounded-panel bg-card p-6 shadow-soft ring-1 ring-line ring-inset motion-safe:animate-rise sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_70%_at_100%_0%,rgb(45_212_191/0.14),transparent_70%)]" aria-hidden="true" />
        <div className="relative flex flex-wrap items-start gap-5">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-teal-400 to-cyan-400 text-on-accent shadow-[0_10px_28px_-12px_rgb(45_212_191/0.7)]" aria-hidden="true">
            <Icon className="size-6" strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="inline-flex items-center gap-2 rounded-full bg-accent-50 px-3 py-1 text-xs font-semibold text-accent-700 ring-1 ring-accent-200 ring-inset">
              <span className="size-1.5 rounded-full bg-teal-400 shadow-[0_0_8px_rgb(45_212_191/0.9)]" aria-hidden="true" />
              Coming in {plan.phase}
            </p>
            <h2 className="mt-3 text-lg">What this section will do</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5 rounded-xl bg-ink-950/[0.03] px-4 py-3 text-sm leading-6 text-ink-700 ring-1 ring-ink-950/[0.06]">
                  <CheckCircle2 className="mt-1 size-4 shrink-0 text-teal-500" aria-hidden="true" />
                  {feature}
                </li>
              ))}
            </ul>
            {plan.meanwhile ? (
              <Link href={plan.meanwhile.href} className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent-700 hover:underline">
                {plan.meanwhile.label} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
