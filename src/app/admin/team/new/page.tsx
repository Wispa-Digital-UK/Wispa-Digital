import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { TeamMemberForm } from "@/components/forms/simple-forms";
import { requireAdmin } from "@/lib/session";
import { createTeamMemberAction } from "../actions";

export const metadata: Metadata = { title: "Add team member" };

export default async function NewTeamMemberPage() {
  await requireAdmin();
  return (
    <>
      <AdminPageHeader title="Add team member" back={{ href: "/admin/team", label: "Team" }} />
      <TeamMemberForm action={createTeamMemberAction} />
    </>
  );
}
