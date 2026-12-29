import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { JobOpeningForm } from "@/components/forms/JobOpeningForm";
import { hiringPaths } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { listTeamOptions } from "@/services/admin-users";
import { listJobLocations } from "@/services/careers";
import { listDepartmentOptions } from "@/services/departments";
import { createJobAction } from "../actions";

export const metadata: Metadata = { title: "New job opening" };

export default async function NewJobPage() {
  const actor = await requirePermission("jobs:create");
  const [departments, locations, staff] = await Promise.all([listDepartmentOptions(actor), listJobLocations(actor), listTeamOptions()]);
  return (
    <>
      <AdminPageHeader
        title="New job opening"
        description="Save it as a draft while you work on it; it goes on the Careers page only when you publish it."
        back={{ href: hiringPaths.jobs, label: "Job openings" }}
      />
      <JobOpeningForm
        action={createJobAction}
        departments={departments}
        locations={locations}
        scoring={null}
        staff={staff}
        canPublish={can(actor, "jobs:publish")}
      />
    </>
  );
}
