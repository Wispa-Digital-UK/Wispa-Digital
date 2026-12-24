import { Pencil, Power, PowerOff, Trash2 } from "lucide-react";
import Link from "next/link";
import { deleteDepartmentAction, setDepartmentActiveAction, updateDepartmentAction } from "@/app/admin/(shell)/hiring/settings/actions";
import { TextField } from "@/components/admin/fields";
import { DepartmentChip } from "@/components/admin/hiring/DepartmentChip";
import { DepartmentColorPicker } from "@/components/admin/hiring/DepartmentColorPicker";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import { ActionButton } from "@/components/admin/row-actions";
import { jobsHref } from "@/lib/hiring-links";
import { plural } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { DepartmentRowProps } from "@/types/hiring";

/** One department: its counts, and editing, switching off and (when no job uses it) deleting. */
export function DepartmentRow({ department, canEdit, canDelete }: DepartmentRowProps) {
  const { id, name, color, active, jobCount, openJobCount, applicantCount } = department;
  return (
    <li className={cn("flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-5", !active && "opacity-70")}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <DepartmentChip name={name} color={color} />
          {active ? null : <span className="text-xs font-medium text-ink-500">Switched off</span>}
        </div>
        <p className="mt-1.5 text-[13px] text-ink-500 tabular-nums">
          {jobCount ? (
            <Link href={jobsHref({ department: id })} className="hover:text-accent-700">
              {plural(jobCount, "job")}, {openJobCount} open
            </Link>
          ) : (
            "No jobs yet"
          )}
          {applicantCount ? ` · ${plural(applicantCount, "applicant")}` : null}
        </p>
      </div>
      {canEdit || canDelete ? (
        <div className="flex flex-wrap items-center gap-2">
          {canEdit ? (
            <>
              <FormDialog
                action={updateDepartmentAction.bind(null, id)}
                title="Edit department"
                description="A new name shows on every job in it, on the Careers page too."
                submitLabel="Save department"
                trigger={<Pencil aria-hidden="true" />}
                triggerLabel={`Edit ${name}`}
                triggerSize="sm"
                size="sm"
              >
                <TextField name="name" label="Name" required maxLength={60} defaultValue={name} />
                <DepartmentColorPicker name="color" label="Colour" defaultValue={color} />
              </FormDialog>
              <ActionButton action={setDepartmentActiveAction.bind(null, id, !active)} ariaLabel={`${active ? "Switch off" : "Switch on"} ${name}`}>
                {active ? <PowerOff aria-hidden="true" /> : <Power aria-hidden="true" />}
                {active ? "Switch off" : "Switch on"}
              </ActionButton>
            </>
          ) : null}
          {canDelete && jobCount === 0 ? (
            <ActionButton
              action={deleteDepartmentAction.bind(null, id)}
              variant="ghost"
              ariaLabel={`Delete ${name}`}
              confirm={{
                title: "Delete this department?",
                body: (
                  <p>
                    <strong>{name}</strong> has no jobs, so nothing else changes.
                  </p>
                ),
                confirmLabel: "Delete department",
              }}
            >
              <Trash2 aria-hidden="true" />
            </ActionButton>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
