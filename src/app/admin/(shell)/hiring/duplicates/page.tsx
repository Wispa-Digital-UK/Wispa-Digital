import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { LookAlikeCard } from "@/components/admin/people/LookAlikeCard";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { hiringPaths } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { listLookAlikes } from "@/services/duplicates";

export const metadata: Metadata = { title: "Duplicates" };

/** Applications that share an email, a phone number or a file, for a person to say whether they are one person. */
export default async function DuplicatesPage() {
  const actor = await requirePermission("applicants:view");
  const { toAsk, answered } = await listLookAlikes(actor);
  const canEdit = can(actor, "applicants:edit");
  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.duplicates} />
      <AdminPageHeader
        title="Might be the same person"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description="These share an email, a phone number or a CV file. No file is ever deleted, and every answer can be taken back."
        stats={[{ label: "to answer", value: toAsk.length, tone: toAsk.length ? "warning" : "neutral" }]}
      />
      <div className="grid gap-5">
        {toAsk.length ? (
          <ul className="grid gap-4 motion-safe:animate-rise">
            {toAsk.map((pair) => (
              <li key={`${pair.people[0].id}-${pair.people[1].id}`}>
                <LookAlikeCard pair={pair} canEdit={canEdit} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-3xl bg-card shadow-soft ring-1 ring-line">
            <EmptyState title="Nothing to answer" description="Applications that look like the same person show up here." />
          </div>
        )}
        {answered.length ? (
          <details>
            <summary className="cursor-pointer text-sm font-medium text-ink-700">Answered ({answered.length})</summary>
            <ul className="mt-4 grid gap-4">
              {answered.map((pair) => (
                <li key={`${pair.people[0].id}-${pair.people[1].id}`}>
                  <LookAlikeCard pair={pair} canEdit={canEdit} />
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
    </>
  );
}
