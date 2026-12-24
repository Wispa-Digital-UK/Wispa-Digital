import { RotateCcw } from "lucide-react";
import { resetEmailTemplateAction, saveEmailTemplateAction } from "@/app/admin/(shell)/hiring/settings/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { TextareaField, TextField } from "@/components/admin/fields";
import { ActionButton } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { LocalTime } from "@/components/ui/LocalTime";
import { hrEmailTemplates } from "@/config/hr-email-templates";
import type { EmailTemplateEditorProps } from "@/types/hiring";

/** One candidate email's wording, with when it goes; HR can change it, or go back to the built-in text. */
export function EmailTemplateEditor({ template, canEdit }: EmailTemplateEditorProps) {
  const config = hrEmailTemplates[template.key];
  return (
    <details className="group rounded-2xl bg-card shadow-soft ring-1 ring-line open:ring-accent-500/30">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-ink-950">{config.label}</span>
          <span className="block text-[13px] text-ink-500">{config.hint}</span>
        </span>
        {template.customised ? (
          <Badge tone="accent">
            Edited{template.updatedByName ? ` by ${template.updatedByName}` : ""}
            {template.updatedAt ? (
              <>
                {" "}
                · <LocalTime value={template.updatedAt} format="relative" />
              </>
            ) : null}
          </Badge>
        ) : (
          <Badge>Built in</Badge>
        )}
      </summary>
      <div className="border-t border-line px-5 py-5">
        {canEdit ? (
          <AdminForm
            key={`${template.key}:${template.updatedAt?.toString() ?? "built-in"}`}
            action={saveEmailTemplateAction.bind(null, template.key)}
            layout="inline"
            submitLabel="Save wording"
            secondary={
              template.customised ? (
                <ActionButton
                  action={resetEmailTemplateAction.bind(null, template.key)}
                  variant="ghost"
                  confirm={{ title: `Reset “${config.label}”?`, body: "Your wording is replaced by the built-in text.", confirmLabel: "Reset" }}
                >
                  <RotateCcw aria-hidden="true" /> Use built-in
                </ActionButton>
              ) : null
            }
          >
            <div className="grid gap-4">
              <TextField name="subject" label="Subject" defaultValue={template.subject} maxLength={200} required />
              <TextareaField name="body" label="Wording" defaultValue={template.body} rows={14} maxLength={10000} required />
            </div>
          </AdminForm>
        ) : (
          <div className="grid gap-2 text-sm">
            <p className="font-medium text-ink-900">{template.subject}</p>
            <p className="whitespace-pre-line text-ink-700">{template.body}</p>
          </div>
        )}
      </div>
    </details>
  );
}
