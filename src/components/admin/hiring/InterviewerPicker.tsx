import { Checkbox } from "@/components/ui/Checkbox";
import type { InterviewerPickerProps } from "@/types/hiring";

/** The team as tick boxes, for who interviews. */
export function InterviewerPicker({ legend, team, people, error, disabled, onChange }: InterviewerPickerProps) {
  return (
    <fieldset disabled={disabled} className="grid gap-3">
      <legend className="mb-3 text-[13px] font-medium text-ink-800">{legend}</legend>
      <ul className="grid gap-2 sm:grid-cols-2">
        {team.map((person) => (
          <li key={person.value}>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl px-3.5 py-3 text-sm ring-1 ring-line ring-inset has-checked:bg-accent-500/[0.06] has-checked:ring-accent-500/40">
              <Checkbox
                name="participantIds"
                value={person.value}
                checked={people.includes(person.value)}
                onChange={(event) => onChange(event.target.checked ? [...people, person.value] : people.filter((id) => id !== person.value))}
              />
              <span className="text-ink-900">{person.label}</span>
            </label>
          </li>
        ))}
      </ul>
      {error ? (
        <p className="text-[13px] text-danger-600" role="alert">
          {error}
        </p>
      ) : (
        <p className="text-[13px] text-ink-500">They are told in the admin, can open the interview and leave feedback.</p>
      )}
    </fieldset>
  );
}
