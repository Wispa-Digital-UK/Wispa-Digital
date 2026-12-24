import { Plus } from "lucide-react";
import { createDepartmentAction } from "@/app/admin/(shell)/hiring/settings/actions";
import { TextField } from "@/components/admin/fields";
import { DepartmentColorPicker } from "@/components/admin/hiring/DepartmentColorPicker";
import { DepartmentRow } from "@/components/admin/hiring/DepartmentRow";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import type { DepartmentManagerProps } from "@/types/hiring";

/** The department list on Hiring settings, with a button to add one. */
export function DepartmentManager({ departments, canEdit, canDelete }: DepartmentManagerProps) {
  return (
    <section aria-labelledby="departments" className="rounded-panel bg-card p-6 shadow-soft ring-1 ring-line ring-inset">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="departments" className="text-lg">
            Departments
          </h2>
          <p className="mt-1 max-w-xl text-sm text-ink-500">
            Every job belongs to one. Switch a department off to stop it being picked for new jobs; its existing jobs keep it.
          </p>
        </div>
        {canEdit ? (
          <FormDialog
            action={createDepartmentAction}
            title="Add a department"
            submitLabel="Add department"
            trigger={
              <>
                <Plus aria-hidden="true" /> Add department
              </>
            }
            size="sm"
          >
            <TextField name="name" label="Name" required maxLength={60} placeholder="e.g. Customer success" />
            <DepartmentColorPicker name="color" label="Colour" defaultValue="slate" />
          </FormDialog>
        ) : null}
      </div>
      {departments.length ? (
        <ul className="mt-2 divide-y divide-line">
          {departments.map((department) => (
            <DepartmentRow key={department.id} department={department} canEdit={canEdit} canDelete={canDelete} />
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-ink-500">No departments yet. Add one before posting a job.</p>
      )}
    </section>
  );
}
