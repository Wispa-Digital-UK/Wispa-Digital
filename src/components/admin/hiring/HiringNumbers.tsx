import Link from "next/link";
import { FilterForm } from "@/components/admin/FilterForm";
import { HiringFunnel } from "@/components/admin/hiring/HiringFunnel";
import { SuggestionBar } from "@/components/admin/hiring/SuggestionBar";
import { Select } from "@/components/ui/Select";
import { applicantsHref, filteredHref, hiringPaths } from "@/lib/hiring-links";
import { plural } from "@/lib/text";
import type { HiringNumbersProps } from "@/types/hiring";

/** One job in numbers: its CVs, what they suggest, and how far people have got. */
export function HiringNumbers({ numbers, jobs }: HiringNumbersProps) {
  const { jobId } = numbers;
  const tiles = [
    { label: "CVs received", value: numbers.files, href: applicantsHref({ job: jobId }) },
    { label: "People", value: numbers.people, href: applicantsHref({ job: jobId }) },
    { label: "Average score", value: numbers.average ?? "–", href: filteredHref({ job: jobId, view: "all" }) },
    { label: "Waiting for a decision", value: numbers.waiting, href: applicantsHref({ job: jobId, status: "new" }) },
    { label: "Positions left", value: numbers.left, href: applicantsHref({ job: jobId, status: "selected" }) },
  ];
  return (
    <section aria-labelledby="hiring-numbers" className="panel-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="hiring-numbers" className="text-lg">
          Job in numbers
        </h2>
        <FilterForm action={hiringPaths.overview} values={{ job: jobId }} label="Pick a job" className="w-full p-0 shadow-none ring-0 sm:w-72">
          <Select name="job" aria-label="Job" defaultValue={jobId}>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.label}
              </option>
            ))}
          </Select>
        </FilterForm>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((tile) => (
          <li key={tile.label}>
            <Link href={tile.href} className="block h-full rounded-xl bg-ink-950/[0.03] px-4 py-3 transition-colors duration-150 hover:bg-ink-950/[0.06]">
              <span className="block font-display text-xl font-semibold text-ink-950">{tile.value}</span>
              <span className="text-xs text-ink-500">{tile.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-6 grid gap-6">
        <SuggestionBar jobId={jobId} counts={numbers} />
        {numbers.check || numbers.unscored ? (
          <p className="-mt-3 text-xs text-ink-500">
            Not in the bar:{" "}
            {[numbers.check ? `${plural(numbers.check, "CV")} to check` : "", numbers.unscored ? `${plural(numbers.unscored, "person", "people")} without a score` : ""].filter(Boolean).join(", ")}.
          </p>
        ) : null}
        {numbers.disagree ? (
          <Link href={filteredHref({ job: jobId, view: "all", disagree: "yes" })} className="-mt-3 justify-self-start text-[13px] font-medium text-warning-700 hover:underline">
            {plural(numbers.disagree, "CV")} to read yourself: our two checks disagree
          </Link>
        ) : null}
        <HiringFunnel interviewing={numbers.interviewing} atOffer={numbers.atOffer} hired={numbers.hired} />
      </div>
    </section>
  );
}
