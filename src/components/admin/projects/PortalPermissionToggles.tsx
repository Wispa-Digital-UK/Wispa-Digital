"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { setPortalPermissionsAction } from "@/app/admin/(shell)/projects/actions";
import { Checkbox } from "@/components/ui/Checkbox";
import { activePortalPermissions, portalPermissionLabels } from "@/config/projects";
import { useToast } from "@/hooks/useToast";
import { PORTAL_PERMISSIONS, type PortalPermission } from "@/types/models/projects";
import type { PortalPermissionTogglesProps } from "@/types/admin";

/** What one portal login may do. Each tick saves at once; their projects are always visible to them. */
export function PortalPermissionToggles({ projectId, userId, name, permissions, disabled }: PortalPermissionTogglesProps) {
  const router = useRouter();
  const toast = useToast();
  const [current, setCurrent] = useOptimistic(permissions);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const toggle = (permission: PortalPermission, on: boolean) => {
    const next = PORTAL_PERMISSIONS.filter((value) => (value === permission ? on : current.includes(value)));
    startTransition(async () => {
      setCurrent(next);
      const result = await setPortalPermissionsAction(projectId, userId, next);
      setError(result.ok ? null : result.message);
      if (result.ok) toast(`${name}: ${portalPermissionLabels[permission].label} ${on ? "on" : "off"}.`);
      router.refresh();
    });
  };

  return (
    <fieldset className="grid gap-1.5" disabled={disabled || pending}>
      <legend className="mb-1 text-xs font-medium text-ink-600">In the portal, {name} can use</legend>
      <div className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
        {activePortalPermissions.map((permission) => (
          <label key={permission} className="flex cursor-pointer items-start gap-2 text-[13px] has-disabled:cursor-not-allowed has-disabled:opacity-60">
            <Checkbox className="mt-0.5" checked={current.includes(permission)} onChange={(event) => toggle(permission, event.target.checked)} />
            <span>
              <span className="font-medium text-ink-900">{portalPermissionLabels[permission].label}</span>
              <span className="block text-xs text-ink-500">{portalPermissionLabels[permission].description}</span>
            </span>
          </label>
        ))}
      </div>
      {error ? (
        <p className="text-xs text-danger-600" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
