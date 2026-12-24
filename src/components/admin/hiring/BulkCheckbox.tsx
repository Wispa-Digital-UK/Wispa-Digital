import { Checkbox } from "@/components/ui/Checkbox";
import type { BulkCheckboxProps } from "@/types/hiring";

/** Picks one applicant for a bulk action. The bulk bar finds the ticked boxes by their group. */
export function BulkCheckbox({ group, id, label }: BulkCheckboxProps) {
  return <Checkbox data-bulk={group} value={id} aria-label={`Select ${label}`} />;
}
