import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DepartmentManager } from "@/components/admin/hiring/DepartmentManager";
import { EmailTemplateEditor } from "@/components/admin/hiring/EmailTemplateEditor";
import { HiringLimitsForm } from "@/components/admin/hiring/HiringLimitsForm";
import { PlaceholderGuide } from "@/components/admin/hiring/PlaceholderGuide";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { hiringPaths } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { listEmailTemplates } from "@/services/candidate-emails";
import { listDepartments } from "@/services/departments";
import { getHiringSettings } from "@/services/hiring-settings";

export const metadata: Metadata = { title: "Hiring settings" };

export default async function HiringSettingsPage() {
  const actor = await requirePermission("jobs:edit");
  const seesTemplates = can(actor, "applicants:view");
  const canDecide = can(actor, "applicants:decide");
  const [departments, settings, templates] = await Promise.all([listDepartments(actor), canDecide ? getHiringSettings() : null, seesTemplates ? listEmailTemplates(actor) : Promise.resolve([])]);
  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.settings} />
      <AdminPageHeader
        title="Hiring settings"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description="How jobs are grouped, how long people may wait, and what candidates receive by email."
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
