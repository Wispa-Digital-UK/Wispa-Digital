import { SelectField, TextareaField, TextField } from "@/components/admin/fields";
import { taskPriorityLabels, taskStatusLabels } from "@/config/projects";
import { labelOptions } from "@/lib/form-fields";
import type { TaskFieldsProps } from "@/types/admin";
import { ChecklistEditor } from "./ChecklistEditor";

/** Everything about a task, for adding one and editing it. */
export function TaskFields({ task, options }: TaskFieldsProps) {
  return (
    <>
      <TextField name="title" label="Title" required defaultValue={task?.title} maxLength={200} autoComplete="off" />
      <TextareaField name="description" label="Details" rows={3} maxLength={4000} defaultValue={task?.description} placeholder="What needs doing, links, acceptance notes…" />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField name="status" label="Status" options={labelOptions(taskStatusLabels)} defaultValue={task?.status ?? "todo"} required />
        <SelectField name="priority" label="Priority" options={labelOptions(taskPriorityLabels)} defaultValue={task?.priority ?? "medium"} required />
        <SelectField name="assigneeId" label="Assignee" options={options.team} emptyLabel="Nobody yet" defaultValue={task?.assigneeId} />
        <TextField name="dueDate" label="Due" type="date" defaultValue={task?.dueDate} />
        <SelectField name="milestoneId" label="Milestone" options={options.milestones} emptyLabel="None" defaultValue={task?.milestoneId} />
        <TextField name="labels" label="Labels" defaultValue={task?.labels.join(", ")} maxLength={300} placeholder="design, copy" hint="Separate with commas." />
      </div>
      <ChecklistEditor name="checklist" defaultValue={task?.checklist ?? []} />
    </>
  );
}
