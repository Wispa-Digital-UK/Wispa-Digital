import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { ActionButton, FlagToggle, MoveButtons } from "@/components/admin/row-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card } from "@/components/ui/card";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { requirePermission } from "@/lib/session";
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
        description="Shown on the About page. Team members can also be blog post authors."
        actions={
          <LinkButton href="/admin/team/new">
            <Plus aria-hidden="true" /> Add member
          </LinkButton>
        }
      />
      <Card>
        {members.length === 0 ? (
          <EmptyState title="No team members yet" action={<LinkButton href="/admin/team/new">Add a team member</LinkButton>} />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH className="w-20">Order</TH>
                <TH>Name</TH>
                <TH>Visible</TH>
                <TH className="text-right">Actions</TH>
              </tr>
            </THead>
            <tbody>
              {members.map((member, index) => (
                <TR key={member.id}>
                  <TD>
                    <MoveButtons label={member.name} action={moveTeamMemberAction.bind(null, member.id)} isFirst={index === 0} isLast={index === members.length - 1} />
                  </TD>
                  <TD>
                    <div className="flex items-center gap-3">
                      {member.photo ? (
                        <MediaThumb src={member.photo.src} alt="" className="size-10 shrink-0 rounded-full" />
                      ) : (
                        <span className="size-10 shrink-0 rounded-full bg-ink-100" aria-hidden="true" />
                      )}
                      <div>
                        <Link href={`/admin/team/${member.id}`} className="font-medium text-ink-950 hover:text-accent-700">
                          {member.name}
                        </Link>
                        <p className="text-xs text-ink-500">{member.role}</p>
                      </div>
                    </div>
                  </TD>
                  <TD>
                    <FlagToggle checked={member.isPublished} label={`Visible: ${member.name}`} action={setTeamMemberPublishedAction.bind(null, member.id)} />
                  </TD>
                  <TD>
                    <div className="flex justify-end gap-2">
                      <LinkButton href={`/admin/team/${member.id}`} variant="secondary" size="sm">
                        Edit
                      </LinkButton>
                      <ActionButton
                        action={deleteTeamMemberAction.bind(null, member.id)}
                        variant="ghost"
                        ariaLabel={`Delete ${member.name}`}
                        confirm={{ title: "Remove this team member?", body: <><strong>{member.name}</strong> will be removed. Their blog posts will show no author.</> }}
                      >
                        Delete
                      </ActionButton>
                    </div>
                  </TD>
                </TR>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
