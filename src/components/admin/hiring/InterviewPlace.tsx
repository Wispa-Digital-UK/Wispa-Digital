import { useId } from "react";
import { FormField } from "@/components/ui/FormField";
import { Select } from "@/components/ui/Select";
import { interviewModes, meetingProviders, modeProviders } from "@/config/hiring";
import { isVideo, modeOf } from "@/lib/interviews";
import type { InterviewMode, InterviewPlaceProps } from "@/types/hiring";
import { MEETING_PROVIDERS, type MeetingProvider } from "@/types/models/hiring";

const MODES = Object.keys(interviewModes) as InterviewMode[];

/** Video, phone or on-site; video asks which service. The form gets the answer as `provider`. */
export function InterviewPlace({ id = "provider", provider, onChange }: InterviewPlaceProps) {
  const group = useId();
  const mode = modeOf(provider);
  return (
    <div className="grid gap-4">
      <input type="hidden" name="provider" value={provider} />
      <fieldset>
        <legend className="mb-2 text-[13px] font-medium text-ink-800">How will you meet?</legend>
        <div className="grid grid-cols-3 gap-2">
          {MODES.map((value) => (
            <label
              key={value}
              className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-3 text-sm ring-1 ring-line ring-inset has-checked:bg-accent-500/[0.06] has-checked:ring-accent-500/40 has-focus-visible:outline-2 has-focus-visible:outline-accent-500 sm:px-3.5"
            >
              <input type="radio" name={group} value={value} checked={mode === value} onChange={() => onChange(modeProviders[value])} className="accent-accent-600" />
              {interviewModes[value]}
            </label>
          ))}
        </div>
      </fieldset>
      {isVideo(provider) ? (
        <FormField label="Video service" htmlFor={id}>
          <Select id={id} value={provider} onChange={(event) => onChange(event.target.value as MeetingProvider)}>
            {MEETING_PROVIDERS.filter(isVideo).map((value) => (
              <option key={value} value={value}>
                {meetingProviders[value].label}
              </option>
            ))}
          </Select>
        </FormField>
      ) : null}
    </div>
  );
}
