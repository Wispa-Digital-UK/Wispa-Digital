import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { TeamMemberForm } from "@/components/forms/TeamMemberForm";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { getTeamMember } from "@/services/team";
import { updateTeamMemberAction } from "../actions";

export const metadata: Metadata = { title: "Edit team member" };

export default async function EditTeamMemberPage({ params }: PageProps<"/admin/team/[id]">) {
  const actor = await requirePermission("content:write");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const member = await getTeamMember(actor, id);
  if (!member) notFound();

  return (
    <>
      <AdminPageHeader title={member.name} description={member.role} back={{ href: "/admin/team", label: "Team" }} />
      <TeamMemberForm action={updateTeamMemberAction.bind(null, member.id)} initial={member} />
    </>
  );
}
