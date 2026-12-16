import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { LeadForm } from "@/components/forms/LeadForm";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { listTeamOptions } from "@/services/admin-users";
import { getLead } from "@/services/leads";
import { updateLeadAction } from "../actions";

export const metadata: Metadata = { title: "Edit lead" };

export default async function EditLeadPage({ params }: PageProps<"/admin/leads/[id]">) {
  const actor = await requirePermission("leads:edit");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [lead, team] = await Promise.all([getLead(actor, id), listTeamOptions()]);
  if (!lead) notFound();

  return (
    <>
      <AdminPageHeader title={lead.name} description={lead.company ?? undefined} back={{ href: `/admin/leads?open=${lead.id}`, label: "Leads" }} />
      <LeadForm action={updateLeadAction.bind(null, lead.id)} initial={lead} team={team} />
    </>
  );
}
