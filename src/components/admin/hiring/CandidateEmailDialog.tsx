"use client";

import { Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState, useTransition } from "react";
import { draftCandidateEmailAction, sendCandidateEmailAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { TextareaField, TextField } from "@/components/admin/fields";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Modal } from "@/components/ui/Modal";
import { hrEmailTemplates } from "@/config/hr-email-templates";
import { useToast } from "@/hooks/useToast";
import type { ActionResult } from "@/types/actions";
import type { CandidateDraft, CandidateEmailDialogProps } from "@/types/hiring";

/**
 * Writes to a candidate from a template, filled in for them, to read and change before it goes. Nothing is sent
 * until Send is pressed; a rejection also needs its "I have read this" box ticked, and never carries the team's
 * internal reason.
 */
export function CandidateEmailDialog({ applicationId, name, email, jobTitle, template, label, variant = "secondary", size = "sm", emailReady, startOpen = false }: CandidateEmailDialogProps) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<CandidateDraft | null>(null);
  const [loading, startLoading] = useTransition();

  const start = () => {
    if (!emailReady) {
      toast("Email isn’t set up yet. Add RESEND_API_KEY and EMAIL_FROM to the environment.", "error");
      return;
    }
    setOpen(true);
    if (!template) {
      setDraft({ to: email, name, subject: `Your application for ${jobTitle}`, message: "" });
      return;
    }
    setDraft(null);
    startLoading(async () => {
      const result = await draftCandidateEmailAction(applicationId, template);
      if (!result.ok || !result.data) {
        setOpen(false);
        toast(result.ok ? "The email couldn’t be prepared." : result.message, "error");
        return;
      }
      setDraft(result.data);
    });
  };

  const openAtStart = useEffectEvent(start);
  useEffect(() => {
    if (!startOpen) return;
    const timer = setTimeout(openAtStart);
    return () => clearTimeout(timer);
  }, [startOpen]);

  const rejection = template === "rejection";
  return (
    <>
      <Button variant={variant} size={size} onClick={start}>
        <Mail aria-hidden="true" /> {label}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={template ? hrEmailTemplates[template].label : `Email ${name}`}
        description={template ? hrEmailTemplates[template].hint : "Sent in your branded layout; their reply comes to you."}
        size="lg"
      >
        {loading || !draft ? (
          <div className="grid gap-3" aria-busy="true" aria-label="Preparing the email">
            <div className="h-10 animate-pulse rounded-xl bg-ink-950/[0.05]" />
            <div className="h-56 animate-pulse rounded-xl bg-ink-950/[0.05]" />
          </div>
        ) : (
          <AdminForm
            key={`${applicationId}:${template ?? "blank"}`}
            action={sendCandidateEmailAction.bind(null, applicationId)}
            submitLabel={rejection ? "Send rejection" : "Send email"}
            layout="inline"
            onSuccess={(result: ActionResult) => {
              setOpen(false);
              toast(result.message ?? "Email sent.", "success");
              router.refresh();
            }}
          >
            <div className="grid gap-4">
              {template ? <input type="hidden" name="template" value={template} /> : null}
              <p className="flex items-center gap-2 rounded-lg bg-ink-950/[0.03] px-3 py-2.5 text-sm ring-1 ring-ink-950/[0.06] ring-inset">
                <span className="text-ink-500">To</span>
                <span className="font-medium text-ink-900">{draft.name}</span>
                <span className="truncate text-ink-500">&lt;{draft.to}&gt;</span>
              </p>
              <TextField name="subject" label="Subject" required maxLength={200} defaultValue={draft.subject} />
              <TextareaField name="message" label="Message" required rows={12} maxLength={10000} defaultValue={draft.message} />
              {rejection ? (
                <label className="flex items-start gap-2.5 rounded-xl bg-warning-50 p-3 text-sm text-ink-800 ring-1 ring-warning-500/25 ring-inset">
                  <Checkbox name="approved" className="mt-0.5" />
                  <span>
                    I have read this email and want to send it to {draft.name}. The team’s internal reason is not included.
                  </span>
                </label>
              ) : null}
            </div>
          </AdminForm>
        )}
      </Modal>
    </>
  );
}
