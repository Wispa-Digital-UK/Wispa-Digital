import { SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import type { MilestoneFieldsProps } from "@/types/admin";

/** A milestone's name, what it covers, its due date and whether the client sees it. */
export function MilestoneFields({ milestone }: MilestoneFieldsProps) {
  return (
    <>
      <TextField name="title" label="Title" required defaultValue={milestone?.title} maxLength={160} autoComplete="off" placeholder="Design signed off" />
      <TextareaField
        name="description"
        label="What's included"
        defaultValue={milestone?.description}
        rows={4}
        maxLength={1000}
        placeholder="Homepage and inner page designs approved, brand colours and fonts agreed, mobile layouts ready for build."
        hint="The client reads this under the milestone, and in the notice they get when it's done."
      />
      <TextField name="dueDate" label="Due" type="date" defaultValue={milestone?.dueDate} />
      <SwitchField
        name="clientVisible"
        label="Show in the client portal"
        description="The client sees its name, what's included, its date and when it's done."
        defaultChecked={milestone?.clientVisible ?? true}
      />
    </>
  );
}
