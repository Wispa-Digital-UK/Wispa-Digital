"use client";

import { useState } from "react";
import { AdminForm } from "@/components/admin/AdminForm";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/hooks/useToast";
import type { FormDialogProps } from "@/types/admin";

/**
 * A button that opens one form in a dialog: add a milestone, schedule a meeting, edit a deliverable. The fields are
 * created when it opens, so a page with many rows doesn't render every row's form up front.
 */
export function FormDialog({
  action,
  title,
  description,
  submitLabel,
  submitVariant,
  trigger,
  triggerVariant = "secondary",
  triggerSize = "md",
  triggerLabel,
  size = "md",
  children,
}: FormDialogProps) {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const close = () => setOpen(false);
  return (
    <>
      <Button variant={triggerVariant} size={triggerSize} aria-label={triggerLabel} title={triggerLabel} onClick={() => setOpen(true)}>
        {trigger}
      </Button>
      <Modal open={open} onClose={close} title={title} description={description} size={size}>
        <AdminForm
          action={action}
          layout="inline"
          submitLabel={submitLabel}
          submitVariant={submitVariant}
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
          <div className="grid gap-5">{children}</div>
        </AdminForm>
      </Modal>
    </>
  );
}
