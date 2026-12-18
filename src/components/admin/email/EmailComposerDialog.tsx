"use client";

import { useRouter } from "next/navigation";
import { sendReplyAction } from "@/app/admin/(shell)/emails/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { TextareaField, TextField } from "@/components/admin/fields";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/hooks/useToast";
import type { ActionResult } from "@/types/actions";
import type { EmailComposerDialogProps } from "@/types/admin";

/**
 * Writes and sends an email to an enquiry, lead or client without leaving the admin. It goes out
 * through Resend in the branded layout, with the company inbox as reply-to, and lands in the record's history.
 */
export function EmailComposerDialog({ open, onClose, recipient, onSent }: EmailComposerDialogProps) {
  const toast = useToast();
  const router = useRouter();
  const { owner, to, name, subject } = recipient;

  return (
    <Modal open={open} onClose={onClose} title={`Email ${name}`} description="Sent in the Wispa Digital layout. Their reply comes to you." size="lg">
      <AdminForm
        key={`${owner.kind}:${owner.id}`}
        action={sendReplyAction.bind(null, owner)}
        submitLabel="Send email"
        layout="inline"
        resetOnSuccess
        onSuccess={(result: ActionResult) => {
          onClose();
          toast(result.message ?? "Email sent.", "success");
          router.refresh();
          onSent?.();
        }}
      >
        <div className="grid gap-4">
          <p className="flex items-center gap-2 rounded-lg bg-ink-950/[0.03] px-3 py-2.5 text-sm ring-1 ring-ink-950/[0.06] ring-inset">
            <span className="text-ink-500">To</span>
            <span className="font-medium text-ink-900">{name}</span>
            <span className="truncate text-ink-500">&lt;{to}&gt;</span>
          </p>
          <TextField name="subject" label="Subject" required maxLength={200} defaultValue={subject} />
          <TextareaField
            name="message"
            label="Message"
            required
            rows={10}
            maxLength={10000}
            placeholder={`Write to ${name.split(/\s+/)[0]}… “Hi ${name.split(/\s+/)[0]},” and your sign-off are added for you.`}
          />
        </div>
      </AdminForm>
    </Modal>
  );
}
