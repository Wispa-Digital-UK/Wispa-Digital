import { SelectField, TextField } from "@/components/admin/fields";
import { degreeFits, factLabels } from "@/config/scoring";
import { factValue } from "@/lib/cv-score";
import type { FactFieldProps } from "@/types/scoring";

const yesNo = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];
const degrees = Object.entries(degreeFits).map(([value, label]) => ({ value, label }));

/** One fact, with the CV's own words under it. */
export function FactField({ fact, value, unclear, quote, max }: FactFieldProps) {
  const { label, hint } = factLabels[fact];
  const shared = {
    name: fact,
    label: hint ? `${label} (${max === undefined ? hint.toLowerCase() : `points, up to ${max}`})` : label,
    defaultValue: factValue(value),
    hint: quote ? `CV: “${quote}”` : unclear ? "Not clear in the CV" : undefined,
  };
  if (fact === "projects" || fact === "work" || fact === "years" || fact === "internship") return <TextField {...shared} inputMode="decimal" placeholder="Not clear" />;
  return <SelectField {...shared} options={fact === "degree" ? degrees : yesNo} emptyLabel="Not clear" />;
}
