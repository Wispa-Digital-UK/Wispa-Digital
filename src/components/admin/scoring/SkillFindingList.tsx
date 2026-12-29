import { Badge } from "@/components/ui/Badge";
import { skillPlaces } from "@/config/scoring";
import type { SkillFindingListProps } from "@/types/scoring";

/** Every skill of the job, where the CV shows it, and the CV's own words for it. */
export function SkillFindingList({ skills }: SkillFindingListProps) {
  return skills.map(({ category, skills: found }) => (
    <div key={category.key}>
      <h4 className="mb-2.5 text-[11px] font-semibold tracking-[0.1em] text-ink-500 uppercase">{category.name}</h4>
      <ul className="divide-y divide-ink-950/[0.06]">
        {found.map((skill) => (
          <li key={skill.key} className="grid gap-1.5 py-2.5 first:pt-0">
            <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="text-sm font-medium text-ink-900">
                {skill.name}
                {skill.mustHave ? <span className="font-normal text-ink-500"> · must have</span> : null}
              </span>
              <span className="flex items-center gap-2.5">
                <Badge tone={skillPlaces[skill.place].tone}>{skillPlaces[skill.place].label}</Badge>
                <span className="text-[13px] text-ink-600 tabular-nums">
                  {skill.points} of {skill.max}
                </span>
              </span>
            </span>
            {skill.quote ? <q className="border-l-2 border-cyan-400/50 pl-3 text-[13px] leading-5 text-ink-700">{skill.quote}</q> : null}
            {skill.mentioned ? <span className="text-[13px] text-ink-600">Mentioned in their answers, which earns no points.</span> : null}
          </li>
        ))}
      </ul>
    </div>
  ));
}
