import { SelectField, TextField } from "@/components/admin/fields";
import { documentVisibilities } from "@/config/hiring";
import type { DocumentFieldsProps } from "@/types/hiring";
import { DOCUMENT_VISIBILITIES } from "@/types/models/hiring";

/** A file's tags, who can open it, and the candidate or job it belongs to. Only admins are offered "Admins only". */
export function DocumentFields({ document, isAdmin, applicants, jobs }: DocumentFieldsProps) {
  const visibilities = DOCUMENT_VISIBILITIES.filter((value) => isAdmin || value !== "admin_only" || document?.visibility === "admin_only");
  return (
    <>
      <TextField name="tags" label="Tags" defaultValue={document?.tags.join(", ")} placeholder="contract, 2027" hint="Separate tags with commas; up to 12." />
      <SelectField
        name="visibility"
        label="Who can open it"
        defaultValue={document?.visibility ?? "hr_only"}
        options={visibilities.map((value) => ({ value, label: `${documentVisibilities[value].label}: ${documentVisibilities[value].hint}` }))}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="applicationId" label="Candidate (optional)" defaultValue={document?.applicationId ?? ""} emptyLabel="None" options={applicants.map((option) => ({ value: option.id, label: option.label }))} />
        <SelectField name="jobId" label="Job (optional)" defaultValue={document?.jobId ?? ""} emptyLabel="None" options={jobs.map((option) => ({ value: option.id, label: option.label }))} />
      </div>
    </>
  );
}
