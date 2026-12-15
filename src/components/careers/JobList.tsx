import { Check } from "@/components/icons";
import { headingId } from "@/lib/rich-text";
import type { JobListProps } from "@/types/site";
import { jobHeading } from "./jobClasses";

/** One titled checklist on a job's page, e.g. Key responsibilities. */
export function JobList({ title, items }: JobListProps) {
  const id = headingId(title);
  return (
    <section aria-labelledby={id} data-reveal>
      <h2 id={id} className={jobHeading}>
        {title}
      </h2>
      <ul className="mt-6 grid gap-3.5">
        {items.map((item, i) => (
          <li key={i} className="grid grid-cols-[26px_minmax(0,1fr)] gap-3.5 text-[clamp(16px,1.15vw,18px)] leading-[1.6] text-fg-2">
            <span className="mt-[0.15em] grid size-6.5 place-items-center rounded-full bg-accent/12 text-accent [&_svg]:size-3.5" aria-hidden="true">
              <Check />
            </span>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
