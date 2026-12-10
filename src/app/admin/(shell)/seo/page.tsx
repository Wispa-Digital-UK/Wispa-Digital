import { ArrowRight, Braces, CornerDownRight, FileX2, SearchCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SearchConsoleCard } from "@/components/admin/seo/SearchConsoleCard";
import { SearchPreview } from "@/components/admin/seo/SearchPreview";
import { SeoCheckList } from "@/components/admin/seo/SeoCheckList";
import { SeoScoreRing } from "@/components/admin/seo/SeoScoreRing";
import { query } from "@/lib/db";
import { demoSearchConsole } from "@/lib/search-console";
import { seoBand } from "@/lib/seo-score";
import { requirePermission } from "@/lib/session";
import { NOT_FOUND_TABLE, REDIRECTS_TABLE, SCHEMAS_TABLE } from "@/models/seo";
import { getSeoSettingsForEdit } from "@/services/seo";
import { getSeoAudit } from "@/services/seo-audit";

export const metadata: Metadata = { title: "SEO" };

const panel = "overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line";
const panelHeading = "flex items-center gap-2 border-b border-line px-5 py-4 text-sm font-semibold text-ink-950";

export default async function SeoOverviewPage() {
  const actor = await requirePermission("seo:manage");
  const [seo, audit, [counts]] = await Promise.all([
    getSeoSettingsForEdit(actor),
    getSeoAudit(actor),
    query<{ redirects: number; schemas: number; misses: number }>(
      `select (select count(*) from ${REDIRECTS_TABLE} where is_enabled)::int as redirects,
              (select count(*) from ${SCHEMAS_TABLE} where is_enabled)::int as schemas,
              (select count(*) from ${NOT_FOUND_TABLE})::int as misses`,
    ),
  ]);
  const band = seoBand(audit.score);
  const tiles = [
    { href: "/admin/seo/redirects", icon: CornerDownRight, label: "Active redirects", value: counts.redirects },
    { href: "/admin/seo/redirects#not-found", icon: FileX2, label: "Missing addresses logged", value: counts.misses },
    { href: "/admin/seo/schema", icon: Braces, label: "Structured data entries", value: counts.schemas },
  ];

  return (
    <div className="grid gap-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section aria-labelledby="seo-health" className={`${panel} motion-safe:animate-rise`}>
          <div className="bg-hero relative flex flex-wrap items-center gap-6 overflow-hidden px-6 py-6 text-white">
            <div className="rounded-full bg-card p-1.5 shadow-lift">
              <SeoScoreRing score={audit.score} size={104} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold tracking-[0.12em] text-white/60 uppercase">SEO health</p>
              <h2 id="seo-health" className="mt-1 text-2xl text-white">
                {band.label}
              </h2>
              <p className="mt-1 max-w-md text-sm text-white/70">
                {audit.counts.critical
                  ? `${audit.counts.critical} critical ${audit.counts.critical === 1 ? "issue" : "issues"} to fix first.`
                  : audit.counts.warning
                    ? `No critical issues. ${audit.counts.warning} ${audit.counts.warning === 1 ? "thing" : "things"} to improve.`
                    : "Every check passes."}{" "}
                Rechecked each time this page opens.
              </p>
            </div>
            <dl className="flex gap-2">
              {(
                [
                  ["Critical", audit.counts.critical, "bg-danger-500"],
                  ["Improve", audit.counts.warning, "bg-sun-400"],
                  ["Passed", audit.counts.pass, "bg-emerald-400"],
                ] as const
              ).map(([label, value, dot]) => (
                <div key={label} className="min-w-20 rounded-2xl bg-white/10 px-3.5 py-2.5 ring-1 ring-white/15 ring-inset">
                  <dt className="flex items-center gap-1.5 text-[11px] text-white/70">
                    <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />
                    {label}
                  </dt>
                  <dd className="mt-0.5 text-xl font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <SeoCheckList checks={audit.checks} />
        </section>

        <aside className="grid content-start gap-6">
          <section aria-labelledby="seo-preview" className={`${panel} motion-safe:animate-rise motion-safe:[animation-delay:60ms]`}>
            <h2 id="seo-preview" className={panelHeading}>
              <SearchCheck className="size-4 text-accent-600" aria-hidden="true" /> Google preview
            </h2>
            <div className="bg-paper/60 p-4">
              <SearchPreview title={seo.seoTitle} description={seo.seoDescription} />
              <p className="mt-2.5 px-1 text-xs text-ink-500">
                The home page, as it may look in results. Every page&apos;s listing is in{" "}
                <Link href="/admin/seo/listings" className="font-medium text-accent-700 hover:underline">
                  Search listings
                </Link>
                .
              </p>
            </div>
          </section>

          <ul className="grid gap-3 motion-safe:animate-rise motion-safe:[animation-delay:120ms]">
            {tiles.map((tile) => (
              <li key={tile.label}>
                <Link href={tile.href} className={`${panel} group flex items-center gap-3.5 px-5 py-4 transition-shadow hover:shadow-raised`}>
                  <span className="grid size-10 place-items-center rounded-xl bg-accent-50 text-accent-700">
                    <tile.icon className="size-4.5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-2xl font-semibold text-ink-950 tabular-nums">{tile.value}</span>
                    <span className="block text-[13px] text-ink-500">{tile.label}</span>
                  </span>
                  <ArrowRight className="size-4 text-ink-400 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <div className="motion-safe:animate-rise motion-safe:[animation-delay:160ms]">
        <SearchConsoleCard summary={demoSearchConsole()} />
      </div>
    </div>
  );
}
