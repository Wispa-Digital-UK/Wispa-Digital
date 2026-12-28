import { MoreOptions } from "@/components/admin/MoreOptions";
import { SkillChips } from "@/components/admin/screening/SkillChips";
import { Badge } from "@/components/ui/Badge";
import { screeningParts, screeningVerdicts } from "@/config/screening";
import { partIsUsed } from "@/lib/cv-match";
import { plural } from "@/lib/text";
import type { CvResultProps } from "@/types/screening";
import { SCREENING_PARTS } from "@/types/models/hiring";

const heading = "mb-2.5 text-[11px] font-semibold tracking-[0.1em] text-ink-500 uppercase";

/** One result: the summary and the skills first, then how the score came about, folded away. */
export function CvResult({ screening, weights }: CvResultProps) {
  const missing = screening.assessments.filter((item) => item.verdict === "not_found").map((item) => item.requirement);
  return (
    <div className="grid gap-5">
      <p className="text-sm leading-6 text-ink-800">{screening.summary}</p>
      <div className="grid gap-2.5">
        <SkillChips label="Matching Skills" items={screening.matchedSkills} tone="matched" />
        <SkillChips label="Missing Requirements" items={missing} tone="missing" />
        {missing.length ? <p className="text-xs text-ink-500">Missing means the check didn’t find it in the CV, not that they can’t do it. Read the CV or ask them.</p> : null}
      </div>

      <MoreOptions label="See details" className="grid gap-5">
        <div>
          <h4 className={heading}>What the score is made of</h4>
          <ul className="grid gap-2.5">
            {SCREENING_PARTS.map((part) => {
              const value = screening.parts[part];
              const used = partIsUsed(part, screening, weights);
              return (
                <li key={part} className="grid gap-1.5">
                  <span className="flex justify-between gap-3 text-[13px]">
                    <span className="text-ink-700">
                      {screeningParts[part].label} {used ? <span className="text-ink-400">· counts {weights[part]}%</span> : null}
                    </span>
                    <span className="shrink-0 text-ink-600 tabular-nums">
                      {!used ? "Not used for this job" : value === null ? "Not clear in the CV" : `${Math.round(value * 100)}%`}
                    </span>
                  </span>
                  {used ? (
                    <span className="h-1 overflow-hidden rounded-full bg-ink-950/[0.06]" aria-hidden="true">
                      <span className="block h-full rounded-full bg-cyan-400" style={{ width: `${(value ?? 0) * 100}%` }} />
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <h4 className={heading}>Experience</h4>
          <p className="text-sm leading-6 text-ink-800">
            {screening.experienceYears === null ? "The CV doesn’t make the years clear." : `About ${plural(screening.experienceYears, "year")}.`}
            {screening.minExperienceYears ? ` The job asks for ${screening.minExperienceYears}+.` : ""} {screening.experienceSummary}
          </p>
        </div>

        <div>
          <h4 className={heading}>Requirement by requirement</h4>
          <ul className="divide-y divide-ink-950/[0.06]">
            {screening.assessments.map((item) => (
              <li key={`${item.part}-${item.requirement}`} className="grid gap-1.5 py-3 first:pt-0">
                <span className="flex items-start justify-between gap-3">
                  <span className="text-sm font-medium text-ink-900">{item.requirement}</span>
                  <Badge tone={screeningVerdicts[item.verdict].tone}>{screeningVerdicts[item.verdict].label}</Badge>
                </span>
                <span className="text-[13px] leading-5 text-ink-600">{item.note}</span>
                {item.evidence ? <q className="border-l-2 border-cyan-400/50 pl-3 text-[13px] leading-5 text-ink-700">{item.evidence}</q> : null}
              </li>
            ))}
          </ul>
        </div>
      </MoreOptions>
    </div>
  );
}
