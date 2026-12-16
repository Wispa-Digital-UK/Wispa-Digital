import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ChangePasswordForm } from "@/components/forms/ChangePasswordForm";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { requireAdmin } from "@/lib/session";
import { roleLabels } from "@/config/permissions";
import { changePasswordAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const actor = await requireAdmin();
  return (
    <>
      <AdminPageHeader title="Account" description="Your sign-in details." />
      <div className="space-y-6">
        <Card>
          <CardHeader title="Profile" />
          <CardBody>
            <dl className="grid gap-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-ink-500">Name</dt>
                <dd className="mt-0.5 text-ink-950">{actor.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Email</dt>
                <dd className="mt-0.5 text-ink-950">{actor.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Role</dt>
                <dd className="mt-0.5">
                  <StatusBadge status={actor.role} label={roleLabels[actor.role]} />
                </dd>
              </div>
            </dl>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Change password" description="Other devices are signed out when you change it." />
          <CardBody>
            <ChangePasswordForm action={changePasswordAction} />
          </CardBody>
        </Card>
      </div>
    </>
  );
}
