"use client";

import { RotateCcw, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, useState, useTransition } from "react";
import { resetRolePermissionsAction, updateRolePermissionsAction } from "@/app/admin/(shell)/users/actions";
import { DeleteConfirmationDialog } from "@/components/admin/data-table/DeleteConfirmationDialog";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { defaultGrants, permissionActionLabels, permissionModules, roleLabels, roleSummaries } from "@/config/permissions";
import { useToast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";
import type { PermissionMatrixProps } from "@/types/admin";
import { PERMISSION_ACTIONS, PERMISSION_MODULES, type EditableRole, type Permission } from "@/types/auth";

const roles = Object.keys(defaultGrants) as EditableRole[];

const groups = [...new Set(PERMISSION_MODULES.map((module) => permissionModules[module].group))].map((group) => ({
  group,
  modules: PERMISSION_MODULES.filter((module) => permissionModules[module].group === group),
}));

const sameGrants = (a: ReadonlySet<string>, b: readonly string[]) => a.size === b.length && b.every((permission) => a.has(permission));

/**
 * What each role may do, module by module. Admins always have everything, so only the other roles are
 * editable. Changes are kept per role until saved; saving applies on everyone's next page load.
 */
export function PermissionMatrix({ matrix, canEdit }: PermissionMatrixProps) {
  const router = useRouter();
  const toast = useToast();
  const [role, setRole] = useState<EditableRole>("manager");
  const [drafts, setDrafts] = useState(() => Object.fromEntries(roles.map((name) => [name, new Set<string>(matrix[name])])) as Record<EditableRole, Set<string>>);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pending, startTransition] = useTransition();

  const draft = drafts[role];
  const dirty = !sameGrants(draft, matrix[role]);
  const isDefault = sameGrants(draft, defaultGrants[role]);

  const setDraft = (next: Set<string>) => setDrafts((current) => ({ ...current, [role]: next }));

  const toggle = (permission: Permission, on: boolean) => {
    const next = new Set(draft);
    if (on) next.add(permission);
    else next.delete(permission);
    // Doing anything in a module means seeing it.
    const [module] = permission.split(":");
    if (on) next.add(`${module}:view`);
    else if (permission.endsWith(":view")) for (const action of PERMISSION_ACTIONS) next.delete(`${module}:${action}`);
    setDraft(next);
  };

  const save = () =>
    startTransition(async () => {
      const result = await updateRolePermissionsAction(role, [...draft]);
      toast(result.ok ? (result.message ?? "Saved.") : result.message, result.ok ? "success" : "error");
      router.refresh();
    });

  const reset = () =>
    startTransition(async () => {
      const result = await resetRolePermissionsAction(role);
      if (result.ok) {
        setDraft(new Set(defaultGrants[role]));
        setConfirmReset(false);
      }
      toast(result.ok ? (result.message ?? "Reset.") : result.message, result.ok ? "success" : "error");
      router.refresh();
    });

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-4" role="tablist" aria-label="Role">
        {roles.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={role === name}
            onClick={() => setRole(name)}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium ring-1 transition-colors duration-150 ring-inset",
              role === name ? "bg-teal-400 text-on-accent ring-transparent shadow-[0_0_16px_rgb(45_212_191/0.35)]" : "text-ink-600 ring-ink-950/10 hover:bg-ink-950/[0.05] hover:text-ink-950",
            )}
          >
            {roleLabels[name]}
            {!sameGrants(drafts[name], matrix[name]) ? <span className="size-1.5 rounded-full bg-sun-500" aria-label="unsaved changes" /> : null}
          </button>
        ))}
        <p className="ml-auto flex items-center gap-1.5 text-xs text-ink-500">
          <ShieldCheck className="size-3.5 text-teal-500" aria-hidden="true" />
          Admins always have every permission.
        </p>
      </div>

      <p className="px-5 pt-4 text-sm text-ink-600">
        <strong className="text-ink-900">{roleLabels[role]}</strong>: {roleSummaries[role]}.
      </p>

      <div className="overflow-x-auto px-5 py-4">
        <table className="w-full min-w-[720px] text-sm">
          <caption className="sr-only">Permissions for {roleLabels[role]}</caption>
          <thead>
            <tr className="text-left text-xs text-ink-500">
              <th scope="col" className="py-2 pr-4 font-medium">
                Module
              </th>
              {PERMISSION_ACTIONS.map((action) => (
                <th key={action} scope="col" className="w-20 py-2 text-center font-medium">
                  {permissionActionLabels[action]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map(({ group, modules }) => (
              <Fragment key={group}>
                <tr>
                  <th colSpan={PERMISSION_ACTIONS.length + 1} scope="colgroup" className="pt-4 pb-1.5 text-left text-[11px] font-semibold tracking-[0.1em] text-ink-400 uppercase">
                    {group}
                  </th>
                </tr>
                {modules.map((module) => {
                  const config = permissionModules[module];
                  return (
                    <tr key={module} className="border-t border-ink-950/[0.05]">
                      <th scope="row" className="py-2.5 pr-4 text-left font-normal text-ink-800">
                        {config.label}
                      </th>
                      {PERMISSION_ACTIONS.map((action) => {
                        const permission: Permission = `${module}:${action}`;
                        return (
                          <td key={action} className="py-2.5 text-center">
                            {config.actions.includes(action) ? (
                              <Checkbox
                                checked={draft.has(permission)}
                                disabled={!canEdit || pending}
                                aria-label={`${roleLabels[role]}: ${permissionActionLabels[action]} ${config.label}`}
                                onChange={(event) => toggle(permission, event.target.checked)}
                              />
                            ) : (
                              <span className="text-ink-300" aria-hidden="true">
                                ·
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {canEdit ? (
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line px-5 py-4">
          <p className="mr-auto text-xs text-ink-500">{draft.size} permissions selected</p>
          <Button variant="ghost" size="sm" disabled={pending || isDefault} onClick={() => setConfirmReset(true)}>
            <RotateCcw aria-hidden="true" /> Reset to defaults
          </Button>
          <Button variant="secondary" size="sm" disabled={pending || !dirty} onClick={() => setDraft(new Set(matrix[role]))}>
            Discard changes
          </Button>
          <Button size="sm" disabled={pending || !dirty} onClick={save}>
            {pending ? "Saving…" : `Save ${roleLabels[role]}`}
          </Button>
        </div>
      ) : null}

      <DeleteConfirmationDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={reset}
        title={`Reset ${roleLabels[role]} to its defaults?`}
        body={`Everyone with the ${roleLabels[role]} role gets the standard permissions back: ${roleSummaries[role]}.`}
        confirmLabel="Reset"
        pending={pending}
      />
    </div>
  );
}
