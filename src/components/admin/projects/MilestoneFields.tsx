import { SwitchField, TextField } from "@/components/admin/fields";
import type { MilestoneFieldsProps } from "@/types/admin";

/** A milestone's name, due date and whether the client sees it. */
export function MilestoneFields({ milestone }: MilestoneFieldsProps) {
  return (
    <>
      <TextField name="title" label="Title" required defaultValue={milestone?.title} maxLength={160} autoComplete="off" placeholder="Design signed off" />
      <TextField name="dueDate" label="Due" type="date" defaultValue={milestone?.dueDate} />
      <SwitchField
        name="clientVisible"
        label="Show in the client portal"
        description="The client sees its name, date and when it's done."
        defaultChecked={milestone?.clientVisible ?? true}
      />
    </>
  );
}
