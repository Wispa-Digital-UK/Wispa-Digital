import { Checkbox } from "@/components/ui/Checkbox";
import type { SkillSwitchProps } from "@/types/scoring";

export function SkillSwitch({ label, checked, onChange, disabled }: SkillSwitchProps) {
  return (
    <label className="flex min-h-6 items-start gap-2 text-[13px] leading-5 text-ink-700">
      <Checkbox checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="mt-0.5" />
      {label}
    </label>
  );
}
