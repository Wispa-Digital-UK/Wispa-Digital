"use client";

import { NumberInput } from "@/components/admin/scoring/NumberInput";
import { WordsInput } from "@/components/admin/scoring/WordsInput";
import type { EducationFieldsProps } from "@/types/scoring";

/** How the degree and the stage of career earn points. */
export function EducationFields({ rules, change, disabled }: EducationFieldsProps) {
  const set = (values: Partial<typeof rules>) => change({ type: "education", values });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <WordsInput id="education-relevant" label="Relevant degrees" value={rules.relevantDegrees} disabled={disabled} placeholder="e.g. computer science, bscs" hint="Separated by commas." onChange={(relevantDegrees) => set({ relevantDegrees })} />
      <NumberInput id="education-relevant-points" label="Points for a relevant degree" value={rules.relevantPoints} max={100} disabled={disabled} onChange={(value) => set({ relevantPoints: value ?? 0 })} />
      <WordsInput id="education-related" label="Related degrees" value={rules.relatedDegrees} disabled={disabled} placeholder="e.g. mathematics, physics" hint="Separated by commas." onChange={(relatedDegrees) => set({ relatedDegrees })} />
      <NumberInput id="education-related-points" label="Points for a related degree" value={rules.relatedPoints} max={100} disabled={disabled} onChange={(value) => set({ relatedPoints: value ?? 0 })} />
      <NumberInput id="education-years" label="Right stage of career: years of work, up to" value={rules.bandYears} max={50} disabled={disabled} hint="Students always count. Leave empty to give the points to everyone." onChange={(bandYears) => set({ bandYears })} />
      <NumberInput id="education-band-points" label="Points for the right stage" value={rules.bandPoints} max={100} disabled={disabled} onChange={(value) => set({ bandPoints: value ?? 0 })} />
    </div>
  );
}
