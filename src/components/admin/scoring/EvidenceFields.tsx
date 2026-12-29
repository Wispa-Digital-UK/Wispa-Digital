"use client";

import { MoreOptions } from "@/components/admin/MoreOptions";
import { NumberInput } from "@/components/admin/scoring/NumberInput";
import { WordsInput } from "@/components/admin/scoring/WordsInput";
import type { EvidenceFieldsProps } from "@/types/scoring";

/** How projects, work and links earn points. */
export function EvidenceFields({ rules, change, disabled }: EvidenceFieldsProps) {
  const set = (values: Partial<typeof rules>) => change({ type: "evidence", values });
  const number = (key: "projectPoints" | "projectMax" | "workPoints" | "githubPoints" | "finalYearPoints" | "extraPoints", label: string, hint?: string) => (
    <NumberInput id={`evidence-${key}`} label={label} hint={hint} value={rules[key]} max={100} disabled={disabled} onChange={(value) => set({ [key]: value ?? 0 })} />
  );
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {number("projectPoints", "For each relevant project")}
        {number("projectMax", "At most for projects")}
        {number("workPoints", "Relevant work or internship")}
        {number("githubPoints", "GitHub link")}
        {number("finalYearPoints", "Final-year project")}
        {number("extraPoints", "Competition, open source or publication")}
      </div>
      <MoreOptions label="What counts as relevant" className="grid gap-4 sm:grid-cols-2">
        <WordsInput id="evidence-words" label="Words that make a project or job relevant" value={rules.words} disabled={disabled} hint="Besides this job’s skills. Separated by commas." onChange={(words) => set({ words })} />
        <NumberInput id="evidence-months" label="Months of relevant work for all its points" value={rules.workMonths} max={240} disabled={disabled} onChange={(value) => set({ workMonths: value ?? 1 })} />
        <WordsInput id="evidence-extra" label="Words that show a competition, open source or publication" value={rules.extraWords} disabled={disabled} hint="Separated by commas." onChange={(extraWords) => set({ extraWords })} />
      </MoreOptions>
    </div>
  );
}
