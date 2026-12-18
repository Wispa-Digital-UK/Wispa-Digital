import { cn } from "@/lib/utils";
import type { ChoicePillsProps } from "@/types/sections";
import { caption, pill } from "../contactFormClasses";

/** One answer from a row of pills. Choosing the current answer again clears it. */
export default function ChoicePills({ label, options, value, onChange }: ChoicePillsProps) {
  return (
    <fieldset className="flex min-w-0 flex-wrap gap-2.5" role="radiogroup">
      <legend className={cn(caption, "mb-3 w-full")}>{label}</legend>
      {options.map(({ label: option }) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={value === option}
          className={pill(value === option)}
          onClick={() => onChange(value === option ? "" : option)}
        >
          {option}
        </button>
      ))}
    </fieldset>
  );
}
