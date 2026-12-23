import { PASSWORD_MIN_LENGTH } from "@/config/passwords";
import { passwordStrength } from "@/lib/password-strength";
import { cn } from "@/lib/utils";
import type { PasswordStrengthMeterProps } from "@/types/forms";

const tones = ["bg-ink-200", "bg-danger-500", "bg-warning-500", "bg-accent-400", "bg-success-500"];
const words = ["text-ink-500", "text-danger-600", "text-warning-700", "text-accent-700", "text-success-700"];

/** Four bars and a word under a new password, filling as it gets harder to guess. Inline, so it can sit in a field's hint. */
export function PasswordStrengthMeter({ value }: PasswordStrengthMeterProps) {
  const { score, label } = passwordStrength(value);
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((bar) => (
          <span key={bar} className={cn("h-1.5 w-8 rounded-full transition-colors duration-300", bar <= score ? tones[score] : "bg-ink-200")} />
        ))}
      </span>
      <span className={cn("text-xs font-medium", words[score])} aria-live="polite">
        {score ? label : `At least ${PASSWORD_MIN_LENGTH} characters. Longer, with a mix of characters, is stronger.`}
      </span>
    </span>
  );
}
