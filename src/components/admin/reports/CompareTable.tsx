import Link from "next/link";
import { StageChip } from "@/components/admin/ats/StageChip";
import { SuggestionBadge } from "@/components/admin/scoring/SuggestionBadge";
import { Badge } from "@/components/ui/Badge";
import { skillPlaces } from "@/config/scoring";
import { applicantHref } from "@/lib/hiring-links";
import { plural } from "@/lib/text";
import { buttonClasses } from "@/lib/ui-classes";
import type { CompareTableProps } from "@/types/reports";

const rowHead = "sticky left-0 z-10 min-w-36 border-r border-b border-line bg-card px-4 py-3 text-left align-top text-[13px] font-medium text-ink-600";
const cell = "min-w-52 border-b border-line px-4 py-3 align-top text-sm text-ink-800";

/** People of one job in columns: suggestion, points and each skill, row by row. */
export function CompareTable({ comparison: { setup, people } }: CompareTableProps) {
  return (
    <div className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-500" tabIndex={0} role="region" aria-label="Comparison">
      <table className="w-full border-separate border-spacing-0">
        <thead>
          <tr>
            <th className={rowHead}>
              <span className="sr-only">What is compared</span>
            </th>
            {people.map((person) => (
              <th key={person.id} scope="col" className={`${cell} text-left font-normal`}>
                <span className="grid justify-items-start gap-2">
                  <span className="font-display text-base font-semibold text-ink-950">{person.name}</span>
                  <StageChip status={person.status} />
                  <Link href={applicantHref(person.id)} className={buttonClasses("secondary", "sm")}>
                    Open profile
                  </Link>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" className={rowHead}>
              Suggestion
            </th>
            {people.map((person) => (
              <td key={person.id} className={cell}>
                <SuggestionBadge suggestion={person.suggestion} />
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className={rowHead}>
              Score
            </th>
            {people.map((person) => (
              <td key={person.id} className={`${cell} font-semibold tabular-nums`}>
                {person.total} of 100
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className={rowHead}>
              Experience
            </th>
            {people.map(({ id, result: { facts } }) => (
              <td key={id} className={cell}>
                {facts.years === null ? "Not clear in the CV" : plural(facts.years, "year")}
              </td>
            ))}
          </tr>
          {setup.categories.map((category) => (
            <tr key={category.key}>
              <th scope="row" className={rowHead}>
                {category.name}
              </th>
              {people.map(({ id, result }) => (
                <td key={id} className={`${cell} tabular-nums`}>
                  {result.categories.find((item) => item.key === category.key)?.points ?? "—"} of {category.points}
                </td>
              ))}
            </tr>
          ))}
          {setup.categories.flatMap((category) =>
            category.skills.map((skill) => (
              <tr key={`${category.key}-${skill.key}`}>
                <th scope="row" className={rowHead}>
                  {skill.name}
                </th>
                {people.map(({ id, result }) => {
                  const place = result.skills.find((item) => item.category === category.key && item.key === skill.key)?.place ?? "none";
                  return (
                    <td key={id} className={cell}>
                      <Badge tone={skillPlaces[place].tone}>{skillPlaces[place].label}</Badge>
                    </td>
                  );
                })}
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  );
}
