import { Switch } from "@/components/ui/Switch";
import { fieldId } from "@/lib/form-fields";
import type { SwitchFieldProps } from "@/types/admin";

export function SwitchField({ name, label, description, defaultChecked }: SwitchFieldProps) {
  const id = fieldId(name);
  return (
    <div className="flex items-start justify-between gap-4">
      <label htmlFor={id} className="cursor-pointer">
        <span className="block text-[13px] font-medium text-ink-800">{label}</span>
        {description ? <span className="mt-0.5 block text-[13px] text-ink-500">{description}</span> : null}
      </label>
      <Switch id={id} name={name} defaultChecked={defaultChecked} className="mt-0.5" />
    </div>
  );
}
