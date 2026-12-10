"use client";

import { useState } from "react";
import { AdminForm } from "@/components/admin/AdminForm";
import { TextField } from "@/components/admin/fields";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { ResetPasswordButtonProps } from "@/types/forms";

export function ResetPasswordButton({ name, action }: ResetPasswordButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        Reset password
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Reset password for ${name}`} description="They'll be signed out everywhere and need the new password to sign in.">
        <AdminForm action={action} submitLabel="Set new password" layout="inline" resetOnSuccess>
          <TextField name="password" label="New password" type="password" required autoComplete="new-password" hint="At least 10 characters." />
        </AdminForm>
      </Modal>
    </>
  );
}
