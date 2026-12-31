import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DriveBackupSection } from "@/components/admin/drive/DriveBackupSection";
import { DriveBackupSkeleton } from "@/components/admin/drive/DriveBackupSkeleton";
import { DepartmentManager } from "@/components/admin/hiring/DepartmentManager";
import { EmailTemplateEditor } from "@/components/admin/hiring/EmailTemplateEditor";
import { HiringLimitsForm } from "@/components/admin/hiring/HiringLimitsForm";
import { PlaceholderGuide } from "@/components/admin/hiring/PlaceholderGuide";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { hiringPaths } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { firstParam } from "@/lib/utils";
import { listEmailTemplates } from "@/services/candidate-emails";
import { listDepartments } from "@/services/departments";
import { getHiringSettings } from "@/services/hiring-settings";

export const metadata: Metadata = { title: "Hiring settings" };

/** “Back up now” copies for a while before it answers. */
export const maxDuration = 300;

export default async function HiringSettingsPage({ searchParams }: PageProps<"/admin/hiring/settings">) {
  const [actor, query] = await Promise.all([requirePermission("jobs:edit"), searchParams]);
  const seesTemplates = can(actor, "applicants:view");
  const canDecide = can(actor, "applicants:decide");
  const [departments, settings, templates] = await Promise.all([listDepartments(actor), canDecide ? getHiringSettings() : null, seesTemplates ? listEmailTemplates(actor) : Promise.resolve([])]);
  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.settings} />
      <AdminPageHeader
        title="Hiring settings"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description="How jobs are grouped, how long people may wait, what candidates receive by email, and the backup."
      />
      <div className="grid gap-10">
        <div className="max-w-4xl motion-safe:animate-rise">
          <DepartmentManager departments={departments} canEdit canDelete={can(actor, "jobs:delete")} />
        </div>
        {settings ? (
          <div className="max-w-4xl">
            <HiringLimitsForm settings={settings} />
          </div>
        ) : null}
        <div id="drive-backup" className="max-w-4xl scroll-mt-24">
          <Suspense fallback={<DriveBackupSkeleton />}>
            <DriveBackupSection actor={actor} outcome={firstParam(query.drive)} />
          </Suspense>
        </div>
        {seesTemplates ? (
          <section aria-labelledby="candidate-emails" className="grid gap-4">
            <div>
              <h2 id="candidate-emails" className="font-display text-lg font-semibold text-ink-950">
                Candidate emails
              </h2>
              <p className="text-sm text-ink-500">
                The wording each email starts from. Every email except “Application received” and reminders can be changed again before it goes.
              </p>
            </div>
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="grid content-start gap-3">
                {templates.map((template) => (
                  <EmailTemplateEditor key={template.key} template={template} canEdit={canDecide} />
                ))}
              </div>
              <PlaceholderGuide />
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
