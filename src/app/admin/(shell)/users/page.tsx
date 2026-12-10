import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ActionButton } from "@/components/admin/row-actions";
import { CreateAdminForm } from "@/components/forms/CreateAdminForm";
import { ResetPasswordButton } from "@/components/forms/ResetPasswordButton";
import { RoleSelect } from "@/components/forms/RoleSelect";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { requirePermission } from "@/lib/session";
import { formatDateTime } from "@/lib/utils";
import { roleLabels } from "@/lib/permissions";
import { listAdmins } from "@/services/admin-users";
import { createAdminAction, removeAdminAction, resetPasswordAction, updateRoleAction } from "./actions";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const actor = await requirePermission("users:manage");
  const admins = await listAdmins(actor);

  return (
    <>
      <AdminPageHeader
        title="Users"
        description="People who can sign in to this admin. Owners can do everything; admins run hiring, the inbox and SEO; HR sees hiring only; editors look after pages, content and the blog. There is no public sign-up."
      />
      <div className="space-y-6">
        <Card>
          <CardHeader title="Admins" description={`${admins.length} account${admins.length === 1 ? "" : "s"}`} />
          <Table>
            <THead>
              <tr>
                <TH>Name</TH>
                <TH>Role</TH>
                <TH>Last active</TH>
                <TH className="text-right">Actions</TH>
              </tr>
            </THead>
            <tbody>
              {admins.map((admin) => {
                const isSelf = admin.id === actor.userId;
                return (
                  <TR key={admin.id}>
                    <TD>
                      <p className="font-medium text-ink-950">
                        {admin.name} {isSelf ? <span className="text-xs font-normal text-ink-500">(you)</span> : null}
                      </p>
                      <p className="text-xs text-ink-500">{admin.email}</p>
                    </TD>
                    <TD>
                      {isSelf ? (
                        <StatusBadge status={admin.role} label={roleLabels[admin.role]} />
                      ) : (
                        <RoleSelect role={admin.role} label={`Role for ${admin.name}`} action={updateRoleAction.bind(null, admin.id)} />
                      )}
                    </TD>
                    <TD className="text-ink-500">{admin.lastSeenAt ? formatDateTime(admin.lastSeenAt) : "Never"}</TD>
                    <TD>
                      <div className="flex justify-end gap-2">
                        {isSelf ? null : (
                          <>
                            <ResetPasswordButton name={admin.name} action={resetPasswordAction.bind(null, admin.id)} />
                            <ActionButton
                              action={removeAdminAction.bind(null, admin.id)}
                              variant="ghost"
                              ariaLabel={`Remove ${admin.name}`}
                              confirm={{
                                title: "Remove this admin?",
                                body: (
                                  <>
                                    <strong>{admin.email}</strong> will lose access immediately. Their past activity stays in the log.
                                  </>
                                ),
                                confirmLabel: "Remove",
                              }}
                            >
                              Remove
                            </ActionButton>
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

        <Card>
          <CardHeader title="Add an admin" description="Creates an account they can sign in with straight away." />
          <CardBody>
            <CreateAdminForm action={createAdminAction} />
          </CardBody>
        </Card>
      </div>
    </>
  );
}
