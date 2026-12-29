import { LinkButton } from "@/components/ui/LinkButton";
import { hiringPaths } from "@/lib/hiring-links";

const STEPS = [
  { title: "Open a job", text: "Under Scoring setup, share 100 points between its skills, then approve it." },
  { title: "People apply", text: "Each CV is read and scored by itself, with a suggestion." },
  { title: "You choose", text: "Shortlist, waitlist or reject. Nobody is moved by a score." },
];

/** How screening works, shown until the first job uses it. */
export function ScreeningSteps() {
  return (
    <section aria-labelledby="screening-steps" className="rounded-3xl bg-card p-6 shadow-soft ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="screening-steps" className="text-[15px] font-semibold text-ink-950">
          Start in three steps
        </h2>
        <LinkButton href={hiringPaths.jobs} size="sm">
          Open job openings
        </LinkButton>
      </div>
      <ol className="mt-5 grid gap-4 sm:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-500/15 text-[13px] font-semibold text-accent-700" aria-hidden="true">
              {index + 1}
            </span>
            <span>
              <span className="block text-sm font-medium text-ink-900">{step.title}</span>
              <span className="block text-[13px] leading-5 text-ink-500">{step.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
