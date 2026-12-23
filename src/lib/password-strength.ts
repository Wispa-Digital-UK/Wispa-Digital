import { PASSWORD_MIN_LENGTH, passwordStrengthLabels } from "@/config/passwords";
import type { PasswordStrength } from "@/types/forms";

/**
 * A rough guide to how hard a new password is to guess, for the hint under the box: length counts most, then the mix
 * of lower case, capitals, numbers and symbols. A password that repeats one character is weak however long it is.
 * Only a hint: the schema checks the length, and nothing here is sent anywhere.
 */
export function passwordStrength(value: string): PasswordStrength {
  if (!value) return { score: 0, label: passwordStrengthLabels[0] };
  if (value.length < PASSWORD_MIN_LENGTH) return { score: 1, label: `${passwordStrengthLabels[1]}: use at least ${PASSWORD_MIN_LENGTH} characters` };
  if (new Set(value).size <= 2) return { score: 2, label: `${passwordStrengthLabels[2]}: mix in other characters` };
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((pattern) => pattern.test(value)).length;
  const points = kinds + (value.length >= 14 ? 1 : 0) + (value.length >= 18 ? 1 : 0);
  if (points <= 2) return { score: 2, label: `${passwordStrengthLabels[2]}: add capitals, numbers or symbols, or make it longer` };
  return points >= 5 ? { score: 4, label: passwordStrengthLabels[4] } : { score: 3, label: passwordStrengthLabels[3] };
}
