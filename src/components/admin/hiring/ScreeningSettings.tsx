import { FormSection } from "@/components/admin/FormSection";
import { SwitchField, TextField } from "@/components/admin/fields";
import { ScreeningWeights } from "@/components/admin/hiring/ScreeningWeights";
import type { ScreeningSettingsProps } from "@/types/hiring";

/** Whether a job's CVs are screened, the score that makes someone recommended, and what the score is made of. */
export function ScreeningSettings({ screening }: ScreeningSettingsProps) {
  return (
    <FormSection title="CV screening" description="Settings are saved now. Scoring itself isn’t running yet.">
      <SwitchField
        name="screeningEnabled"
        label="Screen CVs for this job"
        description="Compares each CV with your criteria. It never rejects anyone: your team decides."
        defaultChecked={screening.enabled}
      />
      <TextField
        name="recommendedScore"
        label="Recommend from (score out of 100)"
        type="number"
        inputMode="numeric"
        defaultValue={screening.recommendedScore}
        hint="Everyone else stays in All applicants."
      />
      <ScreeningWeights initial={screening.weights} />
    </FormSection>
  );
}
