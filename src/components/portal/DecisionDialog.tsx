"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { TextareaField } from "@/components/admin/fields";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/hooks/useToast";
import type { DecisionDialogProps } from "@/types/portal";

/** Confirms an answer before it's sent, with room for a note (and whatever else is passed in). Closes and shows a toast once the team has it. */
export function DecisionDialog({ title, description, action, decision, submitLabel, intro, note, onClose, children }: DecisionDialogProps) {
  const toast = useToast();
  return (
    <Modal open onClose={onClose} title={title} description={description}>
      <AdminForm
        action={action}
        layout="inline"
        submitLabel={submitLabel}
        secondary={
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        }
        onSuccess={(result) => {
          if (result.message) toast(result.message);
          onClose();
        }}
      >
        {decision ? <input type="hidden" name="decision" value={decision} /> : null}
        {intro ? <div className="mb-4 text-sm leading-6 text-ink-600">{intro}</div> : null}
        <div className="space-y-4">
          <TextareaField name="note" label={note.label} required={note.required} placeholder={note.placeholder} rows={4} maxLength={1000} />
          {children}
        </div>
      </AdminForm>
    </Modal>
  );
}
