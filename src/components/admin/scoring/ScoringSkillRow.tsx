"use client";

import { X } from "lucide-react";
import { MoreOptions } from "@/components/admin/MoreOptions";
import { NumberInput } from "@/components/admin/scoring/NumberInput";
import { SkillSwitch } from "@/components/admin/scoring/SkillSwitch";
import { WordsInput } from "@/components/admin/scoring/WordsInput";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import type { ScoringSkillRowProps } from "@/types/scoring";

/** One skill: its name, points and whether it is a must; the rest folded away. */
export function ScoringSkillRow({ category, skill, change, disabled }: ScoringSkillRowProps) {
  const id = `${category}-${skill.key}`;
  const set = (values: Partial<typeof skill>) => change({ type: "skill", category, key: skill.key, values });
  return (
    <li className="grid gap-3 py-4 first:pt-0">
      <div className="grid grid-cols-[minmax(0,1fr)_84px_auto] items-start gap-3">
        <FormField label="Skill" htmlFor={`${id}-name`}>
          <Input id={`${id}-name`} value={skill.name} maxLength={80} disabled={disabled} placeholder="e.g. Python" onChange={(event) => set({ name: event.target.value })} />
        </FormField>
        <NumberInput id={`${id}-points`} label="Points" value={skill.points} max={100} disabled={disabled} onChange={(points) => set({ points: points ?? 0 })} />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          aria-label={`Remove ${skill.name || "this skill"}`}
          onClick={() => change({ type: "remove-skill", category, key: skill.key })}
          className="mt-7 px-2"
        >
          <X aria-hidden="true" />
        </Button>
      </div>
      <SkillSwitch label="Must have: suggest Reject if missing" checked={skill.mustHave} disabled={disabled} onChange={(mustHave) => set({ mustHave })} />
      <MoreOptions label="More for this skill" className="grid gap-4">
        <WordsInput
          id={`${id}-words`}
          label="Other words for it"
          value={skill.words}
          disabled={disabled}
          placeholder="e.g. postgresql, mysql"
          hint="Separated by commas. Any of them in the CV counts. Leave empty to look for the skill’s name."
          onChange={(words) => set({ words })}
        />
        <div className="grid gap-2 sm:grid-cols-2">
          <SkillSwitch label="Show as a gap if missing" checked={skill.showGap} disabled={disabled} onChange={(showGap) => set({ showGap })} />
          <SkillSwitch label="Give less credit if it’s only in the skills list" checked={skill.lessIfListed} disabled={disabled} onChange={(lessIfListed) => set({ lessIfListed })} />
          <SkillSwitch label="Show in skill matrix" checked={skill.inMatrix} disabled={disabled} onChange={(inMatrix) => set({ inMatrix })} />
        </div>
      </MoreOptions>
    </li>
  );
}
