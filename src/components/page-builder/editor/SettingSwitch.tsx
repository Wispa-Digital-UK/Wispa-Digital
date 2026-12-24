import { Switch } from "@/components/ui/Switch";
import type { SettingSwitchProps } from "@/types/editor";

/** An on/off setting: its name and what it does, beside a switch. */
export function SettingSwitch({ label, description, checked, onChange }: SettingSwitchProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3">
      <span>
        <span className="block text-[13px] font-medium text-ink-900">{label}</span>
        <span className="block text-xs text-ink-500">{description}</span>
      </span>
      <Switch checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}
