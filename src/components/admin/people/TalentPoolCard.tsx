import { applyAgainAction, setKeepUntilAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { SelectField, TextField } from "@/components/admin/fields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import type { TalentPoolCardProps } from "@/types/people";

/** How long someone agreed to be kept on file, and putting them forward for another job while that lasts. */
export function TalentPoolCard({ applicationId, name, keepUntil, today, jobs, canDecide }: TalentPoolCardProps) {
  const allowed = keepUntil !== null && keepUntil >= today;
  return (
    <Card>
      <CardHeader title="Talent Pool" description="Kept for a later job. They need to agree to that." />
      <CardBody className="grid gap-5">
        {keepUntil && !allowed ? <p className="text-sm text-danger-600">Their permission has ended. Ask them again, or delete their application.</p> : null}
        {canDecide ? (
          <AdminForm action={setKeepUntilAction.bind(null, applicationId)} layout="inline" submitLabel="Save">
            <TextField name="keepUntil" label="They agreed until" type="date" defaultValue={keepUntil} hint="Leave empty until they have said yes." />
          </AdminForm>
        ) : null}
        {canDecide && allowed ? (
          jobs.length ? (
            <div>
              <FormDialog
                action={applyAgainAction.bind(null, applicationId)}
                title={`Put ${name} forward`}
                description="This makes a new application in New, with the same CV. This one stays as it is. Nothing is emailed."
                submitLabel="Make the application"
                trigger="Put forward for another job"
                triggerSize="sm"
              >
                <SelectField name="jobId" label="Job" required options={jobs} emptyLabel="Pick a job" />
              </FormDialog>
            </div>
          ) : (
            <p className="text-sm text-ink-500">No other job is open right now.</p>
          )
        ) : null}
      </CardBody>
    </Card>
  );
}
