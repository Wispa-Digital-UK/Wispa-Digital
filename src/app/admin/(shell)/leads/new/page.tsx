import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { LeadForm } from "@/components/forms/LeadForm";
import { requirePermission } from "@/lib/session";
import { listTeamOptions } from "@/services/admin-users";
import { createLeadAction } from "../actions";

export const metadata: Metadata = { title: "New lead" };

export default async function NewLeadPage() {
  await requirePermission("leads:create");
  const team = await listTeamOptions();
  return (
    <>
      <AdminPageHeader title="New lead" back={{ href: "/admin/leads", label: "Leads" }} />
      <LeadForm action={createLeadAction} team={team} />
    </>
  );
}
