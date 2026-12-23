"use client";

import { RotateCcw, UserRoundPlus } from "lucide-react";
import { useState } from "react";
import { requestTeamMemberAction } from "@/app/portal/(app)/team/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { SelectField, TextField } from "@/components/admin/fields";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Modal } from "@/components/ui/Modal";
import { teamRelationshipLabels } from "@/config/portal";
import { activePortalPermissions, portalPermissionLabels } from "@/config/projects";
import { useToast } from "@/hooks/useToast";
import { labelOptions } from "@/lib/form-fields";
import type { RequestMemberButtonProps } from "@/types/portal";

/**
 * Asks the team to give a colleague portal access. The team approves it and the person gets an email to set a password.
 * With `again`, it sends a turned-down request once more, the form filled in as it was.
 */
export function RequestMemberButton({ remaining, limit, again }: RequestMemberButtonProps) {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const close = () => setOpen(false);

  if (remaining <= 0) {
    if (again) return <p className="text-xs text-ink-500">Free a place to ask again.</p>;
    return <p className="text-sm text-ink-500">Your portal has its {limit} places filled. Ask your Wispa contact if you need more.</p>;
  }

  return (
    <>
      {again ? (
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
          <RotateCcw aria-hidden="true" /> Request again
        </Button>
      ) : (
        <Button onClick={() => setOpen(true)}>
          <UserRoundPlus aria-hidden="true" /> Request new member
        </Button>
      )}
      <Modal
        open={open}
        onClose={close}
        title={again ? `Ask again for ${again.name}` : "Request a new member"}
        description={
          again
            ? "Change anything that helps, for example what they should be able to use. The team checks it again."
            : "The Wispa team checks every request. Once approved, they get an email to set their password."
        }
        size="lg"
      >
        <AdminForm
          action={requestTeamMemberAction}
          layout="inline"
          submitLabel="Send request"
          secondary={
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
          }
          onSuccess={(result) => {
            if (result.message) toast(result.message);
            close();
          }}
        >
          <div className="grid gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField name="name" label="Name" defaultValue={again?.name} required maxLength={80} autoComplete="off" />
              <TextField name="email" label="Work email" type="email" defaultValue={again?.email} required maxLength={200} autoComplete="off" />
              <TextField name="jobTitle" label="Job title" defaultValue={again?.jobTitle} maxLength={80} autoComplete="off" />
              <SelectField
                name="relationship"
                label="How they work with you"
                options={labelOptions(teamRelationshipLabels)}
                defaultValue={again?.relationship ?? "team_member"}
                required
              />
            </div>
            <fieldset className="grid gap-2">
              <legend className="mb-1 text-[13px] font-medium text-ink-800">What they should be able to use</legend>
              <p className="mb-1 text-xs text-ink-500">They always see your projects. The team makes the final call.</p>
              <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
                {activePortalPermissions.map((permission) => (
                  <label key={permission} className="flex cursor-pointer items-start gap-2 text-[13px]">
                    <Checkbox
                      className="mt-0.5"
                      name="permissions"
                      value={permission}
                      defaultChecked={again ? again.permissions.includes(permission) : permission !== "approvals"}
                    />
                    <span>
                      <span className="font-medium text-ink-900">{portalPermissionLabels[permission].label}</span>
                      <span className="block text-xs text-ink-500">{portalPermissionLabels[permission].description}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </AdminForm>
      </Modal>
    </>
  );
}
