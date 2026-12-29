"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { MoreOptions } from "@/components/admin/MoreOptions";
import { EducationFields } from "@/components/admin/scoring/EducationFields";
import { EvidenceFields } from "@/components/admin/scoring/EvidenceFields";
import { NumberInput } from "@/components/admin/scoring/NumberInput";
import { PointsTotal } from "@/components/admin/scoring/PointsTotal";
import { ScoringSkillRow } from "@/components/admin/scoring/ScoringSkillRow";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/card";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { MAX_SKILLS } from "@/config/scoring";
import { pointsInside } from "@/lib/scoring-setup";
import type { ScoringCategoryCardProps } from "@/types/scoring";

/** One category: its share of the 100 points, and what earns them. */
export function ScoringCategoryCard({ category, setup, problems, change, disabled }: ScoringCategoryCardProps) {
  const { key, name, from, skills } = category;
  const set = (values: Extract<Parameters<typeof change>[0], { type: "category" }>["values"]) => change({ type: "category", key, values });
  const at = setup.categories.findIndex((item) => item.key === key);
  const moves = [
    { by: -1, label: "Move up", Icon: ArrowUp, end: at === 0 },
    { by: 1, label: "Move down", Icon: ArrowDown, end: at === setup.categories.length - 1 },
  ] as const;
  return (
    <Card>
      <CardBody className="grid gap-5">
        <div className="grid grid-cols-[minmax(0,1fr)_84px] items-start gap-3">
          <FormField label="Category" htmlFor={`${key}-category`}>
            <Input id={`${key}-category`} value={name} maxLength={80} disabled={disabled} placeholder="e.g. Programming" onChange={(event) => set({ name: event.target.value })} />
          </FormField>
          <NumberInput id={`${key}-category-points`} label="Points" value={category.points} max={100} disabled={disabled} onChange={(points) => set({ points: points ?? 0 })} />
        </div>
        <PointsTotal used={pointsInside(category, setup)} of={category.points} />

        {from === "skills" ? (
          <>
            {skills.length ? (
              <ul className="divide-y divide-line">
                {skills.map((skill) => (
                  <ScoringSkillRow key={skill.key} category={key} skill={skill} change={change} disabled={disabled} />
                ))}
              </ul>
            ) : null}
            <div>
              <Button type="button" variant="secondary" size="sm" disabled={disabled || skills.length >= MAX_SKILLS} onClick={() => change({ type: "add-skill", category: key })}>
                <Plus aria-hidden="true" /> Add a skill
              </Button>
            </div>
          </>
        ) : from === "evidence" ? (
          <EvidenceFields rules={setup.evidence} change={change} disabled={disabled} />
        ) : (
          <EducationFields rules={setup.education} change={change} disabled={disabled} />
        )}

        {problems.length ? (
          <ul className="grid gap-1 text-[13px] text-warning-700">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        ) : null}

        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-line pt-4">
          <MoreOptions label="Advanced" className="grid gap-4">
            <FormField label="Shorter name in reports" htmlFor={`${key}-report`} hint="Leave empty to use the category’s name.">
              <Input id={`${key}-report`} value={category.reportName} maxLength={80} disabled={disabled} onChange={(event) => set({ reportName: event.target.value })} />
            </FormField>
            {from === "evidence" ? (
              <FormField label="Heading for the projects and work column in reports" htmlFor={`${key}-evidence-report`}>
                <Input id={`${key}-evidence-report`} value={setup.evidence.reportName} maxLength={120} disabled={disabled} onChange={(event) => change({ type: "evidence", values: { reportName: event.target.value } })} />
              </FormField>
            ) : null}
          </MoreOptions>
          <div className="flex flex-wrap items-center gap-1">
            {/* Not disabled at the ends, so the keyboard stays on the button that was pressed. */}
            {moves.map(({ by, label, Icon, end }) => (
              <Button
                key={by}
                variant="ghost"
                size="sm"
                disabled={disabled}
                aria-disabled={end}
                aria-label={`${label}: ${name || "category"}`}
                className="aria-disabled:cursor-default aria-disabled:opacity-40"
                onClick={() => (end ? undefined : change({ type: "move-category", key, by }))}
              >
                <Icon aria-hidden="true" /> {label}
              </Button>
            ))}
            <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={() => change({ type: "remove-category", key })}>
              <Trash2 aria-hidden="true" /> Remove category
            </Button>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
