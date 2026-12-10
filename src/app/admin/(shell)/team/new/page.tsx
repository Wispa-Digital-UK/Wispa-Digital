import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { TeamMemberForm } from "@/components/forms/TeamMemberForm";
import { requirePermission } from "@/lib/session";
import { createTeamMemberAction } from "../actions";

export const metadata: Metadata = { title: "Add team member" };

export default async function NewTeamMemberPage() {
  await requirePermission("content:write");
  return (
    <>
      <AdminPageHeader title="Add team member" back={{ href: "/admin/team", label: "Team" }} />
      <TeamMemberForm action={createTeamMemberAction} />
    </>
  );
}
