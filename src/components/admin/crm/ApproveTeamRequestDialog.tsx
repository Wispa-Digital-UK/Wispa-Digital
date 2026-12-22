"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { AdminForm } from "@/components/admin/AdminForm";
import { InviteLink } from "@/components/admin/users/InviteLink";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Modal } from "@/components/ui/Modal";
import { activePortalPermissions, portalPermissionLabels } from "@/config/projects";
import { useToast } from "@/hooks/useToast";
import type { ApproveTeamRequestDialogProps } from "@/types/admin";
import type { InviteResult } from "@/types/services";

/**
 * Approves a client's request for a new portal login. The boxes start at what the client asked for; the team has the
 * last word. When email isn't set up the dialog stays open on the link, so it can be copied and passed on.
 */
export function ApproveTeamRequestDialog({ request, action }: ApproveTeamRequestDialogProps) {
  const [open, setOpen] = useState(false);
  const [invite, setInvite] = useState<InviteResult | null>(null);
  const toast = useToast();

  const close = () => {
    setOpen(false);
    setInvite(null);
  };

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <Check aria-hidden="true" /> Approve
      </Button>
      <Modal open={open} onClose={close} title={`Give ${request.name} portal access`} description={`${request.email} gets a link to set their password.`}>
        {invite ? (
          <div className="grid gap-4">
            <InviteLink invite={invite} />
            <div className="flex justify-end">
              <Button variant="secondary" onClick={close}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <AdminForm
            action={action}
            layout="inline"
            submitLabel="Approve and invite"
            secondary={
              <Button type="button" variant="ghost" onClick={close}>
                Cancel
              </Button>
            }
            onSuccess={(result) => {
              if (result.message) toast(result.message);
              if (result.ok && result.data && !result.data.emailed) setInvite(result.data);
              else close();
            }}
          >
            <fieldset className="grid gap-2">
              <legend className="mb-1 text-[13px] font-medium text-ink-800">In the portal, they can use</legend>
              <p className="mb-1 text-xs text-ink-500">Their company’s projects are always visible to them.</p>
              {activePortalPermissions.map((permission) => (
                <label key={permission} className="flex cursor-pointer items-start gap-2 text-[13px]">
                  <Checkbox className="mt-0.5" name="permissions" value={permission} defaultChecked={request.permissions.includes(permission)} />
                  <span>
                    <span className="font-medium text-ink-900">{portalPermissionLabels[permission].label}</span>
                    <span className="block text-xs text-ink-500">{portalPermissionLabels[permission].description}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          </AdminForm>
        )}
      </Modal>
    </>
  );
}
