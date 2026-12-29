import { FormSection } from "@/components/admin/FormSection";
import { SelectField } from "@/components/admin/fields";
import type { JobPeopleFieldsProps } from "@/types/offers";

/** Who runs this job's hiring and who decides: reminders go to the recruiter, offers to the hiring manager. */
export function JobPeopleFields({ staff, team }: JobPeopleFieldsProps) {
  return (
    <FormSection title="People" description="Only the team sees this.">
      <SelectField name="recruiterId" label="Recruiter" options={staff} emptyLabel="Nobody yet" defaultValue={team?.recruiterId} hint="Gets the reminders for this job." />
      <SelectField name="hiringManagerId" label="Hiring manager" options={staff} emptyLabel="Nobody yet" defaultValue={team?.hiringManagerId} hint="Approves its offers and sees their salaries." />
    </FormSection>
  );
}
