"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { SwitchField, TextareaField } from "@/components/admin/fields";
import type { StaffReplyFormProps } from "@/types/admin";

/** Reply to the client (they see it in their portal and get a notification), or leave a note only the team sees. */
export function StaffReplyForm({ action }: StaffReplyFormProps) {
  return (
    <AdminForm action={action} layout="inline" submitLabel="Send" resetOnSuccess>
      <div className="space-y-4">
        <TextareaField name="body" label="Reply" required rows={4} maxLength={5000} placeholder="Write to the client…" />
        <SwitchField name="internal" label="Internal note" description="Only the team sees it. The client isn't told." />
      </div>
    </AdminForm>
  );
}
