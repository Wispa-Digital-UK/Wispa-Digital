import { PencilLine } from "lucide-react";
import { setCandidateLinksAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { TextField } from "@/components/admin/fields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import type { CandidateLinksDialogProps } from "@/types/hiring";

/** Puts right where someone lives and their links, when the form or the CV has them wrong. */
export function CandidateLinksDialog({ applicationId, links }: CandidateLinksDialogProps) {
  return (
    <FormDialog
      action={setCandidateLinksAction.bind(null, applicationId)}
      title="Location and links"
      description="These also show in the hiring report. Empty a box if there is none."
      submitLabel="Save"
      trigger={
        <>
          <PencilLine aria-hidden="true" /> Edit
        </>
      }
      triggerVariant="ghost"
      triggerSize="sm"
      triggerLabel="Edit location and links"
    >
      <TextField name="location" label="Location" defaultValue={links.location} maxLength={120} placeholder="City, country" />
      <TextField name="linkedin" label="LinkedIn" defaultValue={links.linkedin} maxLength={300} inputMode="url" placeholder="linkedin.com/in/name" />
      <TextField name="github" label="GitHub" defaultValue={links.github} maxLength={300} inputMode="url" placeholder="github.com/name" hint="If the job gives points for a GitHub link, the score changes with it." />
    </FormDialog>
  );
}
