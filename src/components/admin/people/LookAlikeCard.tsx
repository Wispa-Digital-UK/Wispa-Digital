import Link from "next/link";
import { askAgainAction, differentPeopleAction, samePersonAction } from "@/app/admin/(shell)/hiring/duplicates/actions";
import { StageChip } from "@/components/admin/ats/StageChip";
import { ActionButton } from "@/components/admin/row-actions";
import { LocalTime } from "@/components/ui/LocalTime";
import { applicantHref } from "@/lib/hiring-links";
import { namesList } from "@/lib/interviews";
import type { LookAlikeCardProps } from "@/types/people";

/** Two applications side by side, what is the same and what isn't, and the question. */
export function LookAlikeCard({ pair, canEdit }: LookAlikeCardProps) {
  const [one, two] = pair.people;
  const names = `${one.name} and ${two.name}`;
  return (
    <article className="rounded-3xl bg-card p-5 shadow-soft ring-1 ring-line sm:p-6" aria-label={names}>
      <p className="text-sm text-ink-700">
        Same <strong className="text-ink-950">{namesList(pair.same)}</strong>
        {pair.different.length ? (
          <>
            {" "}
            · different <strong className="text-ink-950">{namesList(pair.different)}</strong>
          </>
        ) : null}
      </p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {pair.people.map((person) => (
          <li key={person.id} className="rounded-xl p-4 text-[13px] ring-1 ring-line ring-inset">
            <Link href={applicantHref(person.id)} className="text-sm font-medium text-ink-950 hover:text-accent-700">
              {person.name}
            </Link>
            <p className="mt-1 text-ink-700">{person.jobTitle}</p>
            <p className="mt-2 break-all text-ink-600">{person.email}</p>
            <p className="text-ink-600">{person.phone ?? "No phone"}</p>
            <p className="break-all text-ink-600">{person.cvFilename ?? "No CV"}</p>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-ink-500">
              <StageChip status={person.status} />
              <span>
                Applied <LocalTime value={person.createdAt} format="date" />
              </span>
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {pair.answer ? (
          <>
            <p className="text-[13px] text-ink-600">
              {pair.answer.samePerson ? "Same person" : "Different people"}, said {pair.answer.byName} <LocalTime value={pair.answer.at} format="relative" />
            </p>
            {canEdit ? (
              <ActionButton action={askAgainAction.bind(null, one.id, two.id)} variant="ghost" ariaLabel={`Take back the answer for ${names}`}>
                Take back
              </ActionButton>
            ) : null}
          </>
        ) : canEdit ? (
          <>
            <ActionButton action={samePersonAction.bind(null, one.id, two.id)} variant="primary" ariaLabel={`${names} are the same person`}>
              Same person
            </ActionButton>
            <ActionButton action={differentPeopleAction.bind(null, one.id, two.id)} ariaLabel={`${names} are different people`}>
              Different people
            </ActionButton>
            <p className="text-xs text-ink-500">{pair.sameJob ? "“Same person” makes them one application with both files." : "They applied for different jobs, so both applications stay either way."}</p>
          </>
        ) : null}
      </div>
    </article>
  );
}
