import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ActionButton } from "@/components/admin/row-actions";
import { PermissionMatrix } from "@/components/admin/users/PermissionMatrix";
import { ResendInviteButton } from "@/components/admin/users/ResendInviteButton";
import { InviteAdminForm } from "@/components/forms/InviteAdminForm";
import { ResetPasswordButton } from "@/components/forms/ResetPasswordButton";
import { RoleSelect } from "@/components/forms/RoleSelect";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { roleLabels } from "@/config/permissions";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { plural } from "@/lib/text";
import { getRolePermissionMatrix, listAdmins } from "@/services/admin-users";
import { LocalTime } from "@/components/ui/LocalTime";
import {
  inviteAdminAction,
  removeAdminAction,
  resetPasswordAction,
  setAdminStatusAction,
  updateRoleAction,
} from "./actions";

export const metadata: Metadata = { title: "Users and roles" };

export default async function UsersPage() {
  const actor = await requirePermission("users:view");
  const [admins, matrix] = await Promise.all([listAdmins(actor), getRolePermissionMatrix(actor)]);
  const canEdit = can(actor, "users:edit");
  const canDelete = can(actor, "users:delete");
  const invited = admins.filter((admin) => admin.status === "invited").length;

  return (
    <>
      <AdminPageHeader
        title="Users and roles"
        description="Who can sign in to this admin and what each role may do. People join by invite only; there is no public sign-up."
      />
      <div className="space-y-6">
        <Card>
          <CardHeader title="Team" description={`${plural(admins.length, "account")}${invited ? ` · ${plural(invited, "invite")} waiting` : ""}`} />
          <Table>
            <THead>
              <tr>
                <TH>Name</TH>
                <TH>Role</TH>
                <TH>Status</TH>
                <TH>Last sign-in</TH>
                <TH className="text-right">Actions</TH>
              </tr>
            </THead>
            <tbody>
              {admins.map((admin) => {
                const isSelf = admin.id === actor.userId;
                const expired = admin.status === "invited" && admin.inviteExpired;
                return (
                  <TR key={admin.id}>
                    <TD>
                      <p className="font-medium text-ink-950">
                        {admin.name} {isSelf ? <span className="text-xs font-normal text-ink-500">(you)</span> : null}
                      </p>
                      <p className="text-xs text-ink-500">{admin.email}</p>
                    </TD>
                    <TD>
                      {isSelf || !canEdit ? (
                        <StatusBadge status={admin.role} label={roleLabels[admin.role]} />
                      ) : (
                        <RoleSelect role={admin.role} label={`Role for ${admin.name}`} action={updateRoleAction.bind(null, admin.id)} />
                      )}
                    </TD>
                    <TD>
                      <StatusBadge status={expired ? "expired" : admin.status} label={expired ? "Invite expired" : undefined} />
                      {admin.status === "invited" && admin.inviteExpiresAt && !expired ? (
                        <p className="mt-1 text-[11px] text-ink-500">Link works until <LocalTime value={admin.inviteExpiresAt} withZone /></p>
                      ) : null}
                    </TD>
                    <TD className="whitespace-nowrap text-ink-500">{admin.lastLoginAt ? <LocalTime value={admin.lastLoginAt} /> : "Never"}</TD>
                    <TD>
                      <div className="flex flex-wrap justify-end gap-2">
                        {isSelf ? null : (
                          <>
                            {canEdit && admin.status === "invited" ? <ResendInviteButton userId={admin.id} name={admin.name} /> : null}
                            {canEdit && admin.status === "active" ? (
                              <>
                                <ResetPasswordButton name={admin.name} action={resetPasswordAction.bind(null, admin.id)} />
                                <ActionButton
                                  action={setAdminStatusAction.bind(null, admin.id, "suspended")}
                                  variant="secondary"
                                  confirm={{
                                    title: `Suspend ${admin.name}?`,
                                    body: "They are signed out everywhere and can’t sign in until you reactivate them. Nothing they made is removed.",
                                    confirmLabel: "Suspend",
                                  }}
                                >
                                  Suspend
                                </ActionButton>
                              </>
                            ) : null}
                            {canEdit && admin.status === "suspended" ? (
                              <ActionButton action={setAdminStatusAction.bind(null, admin.id, "active")} variant="secondary">
                                Reactivate
                              </ActionButton>
                            ) : null}
                            {canDelete ? (
                              <ActionButton
                                action={removeAdminAction.bind(null, admin.id)}
                                variant="ghost"
                                ariaLabel={`Remove ${admin.name}`}
                                confirm={{
                                  title: "Remove this account?",
                                  body: (
                                    <>
                                      <strong>{admin.email}</strong> loses access immediately. Their past activity stays in the log.
                                    </>
                                  ),
                                  confirmLabel: "Remove",
                                }}
                              >
                                Remove
                              </ActionButton>
                            ) : null}
                          </>
                        )}
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </tbody>
          </Table>
        </Card>

        {can(actor, "users:create") ? (
          <Card>
            <CardHeader title="Invite someone" description="They get a link to set their own password. Until they do, they show as invited." />
            <CardBody>
              <InviteAdminForm action={inviteAdminAction} />
            </CardBody>
          </Card>
        ) : null}

        <Card className="overflow-hidden">
          <CardHeader title="Roles and permissions" description="Tick what each role may do. View is needed for anything else in a module." />
          <PermissionMatrix matrix={matrix} canEdit={canEdit} />
        </Card>
      </div>
    </>
  );
}
