import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DataTable, DeleteAction, EditAction, RecordCell, TableActions, ViewAction } from "@/components/admin/data-table";
import { TeamMemberDetails } from "@/components/admin/details";
import { FlagToggle } from "@/components/admin/row-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card } from "@/components/ui/card";
import { visibilityStats } from "@/lib/admin-stats";
import { requirePermission } from "@/lib/session";
import { initials } from "@/lib/text";
import { listTeam } from "@/services/team";
import { deleteTeamMemberAction, moveTeamMemberAction, setTeamMemberPublishedAction } from "./actions";

export const metadata: Metadata = { title: "Team" };

export default async function TeamAdminPage() {
  const actor = await requirePermission("content:write");
  const members = await listTeam(actor);

  return (
    <>
      <AdminPageHeader
        title="Team"
        stats={visibilityStats(members, "visible")}
        description="Shown on the About page. Team members can also be blog post authors."
        actions={
          <LinkButton href="/admin/team/new">
            <Plus aria-hidden="true" /> Add member
          </LinkButton>
        }
      />
      <Card className="overflow-hidden">
        <DataTable
          caption="Team members"
          title="Team members"
          rows={members}
          rowKey={(member) => member.id}
          searchText={(member) => `${member.name} ${member.role}`}
          reorder={(member) => ({ label: member.name, action: moveTeamMemberAction.bind(null, member.id) })}
          empty={<EmptyState title="No team members yet" action={<LinkButton href="/admin/team/new">Add a team member</LinkButton>} />}
          columns={[
            {
              key: "name",
              header: "Name",
              sortValue: (member) => member.name,
              cell: (member) => (
                <RecordCell
                  title={member.name}
                  href={`/admin/team/${member.id}`}
                  subtitle={member.role}
                  image={member.photo?.src}
                  fallback={initials(member.name)}
                  shape="circle"
                />
              ),
            },
            {
              key: "visible",
              header: "Visible",
              sortValue: (member) => (member.isPublished ? 1 : 0),
              cell: (member) => (
                <FlagToggle checked={member.isPublished} label={`Visible: ${member.name}`} action={setTeamMemberPublishedAction.bind(null, member.id)} />
              ),
            },
          ]}
          actions={(member) => (
            <TableActions label={member.name}>
              <ViewAction label={member.name} title={member.name} description={member.role} editHref={`/admin/team/${member.id}`}>
                <TeamMemberDetails member={member} />
              </ViewAction>
              <EditAction href={`/admin/team/${member.id}`} label={member.name} />
              <DeleteAction
                action={deleteTeamMemberAction.bind(null, member.id)}
                label={member.name}
                title="Remove this team member?"
                body={
                  <>
                    <strong>{member.name}</strong> will be removed. Their blog posts will show no author.
                  </>
                }
              />
            </TableActions>
          )}
        />
      </Card>
    </>
  );
}
