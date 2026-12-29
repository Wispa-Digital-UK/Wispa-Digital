import { saveHiringSettingsAction } from "@/app/admin/(shell)/hiring/settings/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { SwitchField, TextField } from "@/components/admin/fields";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { stageLimits } from "@/config/hiring";
import type { HiringLimitsFormProps } from "@/types/hiring";
import { STAGE_LIMITS } from "@/types/models/hiring";

/** How long people may wait at each step, and whether a new job needs a yes before it is published. */
export function HiringLimitsForm({ settings }: HiringLimitsFormProps) {
  return (
    <Card>
      <CardHeader title="Time limits" description="Whoever waits longer shows as late in the To do list, and the job’s recruiter gets one reminder here. Nobody is moved or emailed." />
      <CardBody>
        <AdminForm action={saveHiringSettingsAction} layout="inline" submitLabel="Save">
          <div className="grid gap-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {STAGE_LIMITS.map((limit) => (
                <TextField key={limit} name={limit} label={`${stageLimits[limit].label} (days)`} type="number" inputMode="numeric" required defaultValue={settings.limits[limit]} hint={stageLimits[limit].hint} />
              ))}
            </div>
            <SwitchField
              name="jobApproval"
              label="New jobs need approval"
              description="A draft can be published only after its hiring manager says yes."
              defaultChecked={settings.jobApproval}
            />
          </div>
        </AdminForm>
      </CardBody>
    </Card>
  );
}
