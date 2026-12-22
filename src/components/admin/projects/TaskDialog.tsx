"use client";

import { Trash2 } from "lucide-react";
import { deleteTaskAction } from "@/app/admin/(shell)/projects/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { ActionButton } from "@/components/admin/row-actions";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/hooks/useToast";
import { formatDate } from "@/lib/utils";
import type { TaskDialogProps } from "@/types/admin";
import { TaskFields } from "./TaskFields";

/** Adds a task, or opens one to edit, tick off its checklist or delete it. Without tasks:edit it opens read-only. */
export function TaskDialog({ open, onClose, task, action, options, canEdit, canDelete }: TaskDialogProps) {
  const toast = useToast();
  if (task && !canEdit) {
    return (
      <Modal open={open} onClose={onClose} size="lg" title={task.title} description={`Added ${formatDate(task.createdAt)} · you can view this task, not change it`}>
        <fieldset disabled className="grid gap-5">
          <TaskFields task={task} options={options} />
        </fieldset>
        <div className="mt-6 flex justify-end">
          <Button type="button" variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </Modal>
    );
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={task ? task.title : "New task"}
      description={task ? `Added ${formatDate(task.createdAt)}${task.completedAt ? ` · done ${formatDate(task.completedAt)}` : ""}` : "Only the team sees tasks."}
    >
      <AdminForm
        key={task?.id ?? "new"}
        action={action}
        layout="inline"
        submitLabel={task ? "Save task" : "Add task"}
        secondary={
          <>
            {task && canDelete ? (
              <ActionButton
                action={deleteTaskAction.bind(null, task.id)}
                variant="ghost"
                size="md"
                className="mr-auto"
                confirm={{ title: `Delete “${task.title}”?`, body: "The task and its checklist are gone for good.", confirmLabel: "Delete" }}
              >
                <Trash2 aria-hidden="true" /> Delete
              </ActionButton>
            ) : null}
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
          </>
        }
        onSuccess={(result) => {
          if (result.message) toast(result.message);
          onClose();
        }}
      >
        <div className="grid gap-5">
          <TaskFields task={task} options={options} />
        </div>
      </AdminForm>
    </Modal>
  );
}
