import { Accent } from "@/components/site/Accent";
import { ButtonLink } from "@/components/site/ButtonLink";
import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import { inDepartment } from "@/lib/careers";
import type { JobRelatedProps } from "@/types/site";
import { JobCard } from "./JobCard";

/** The foot of a job's page: up to three other openings, and the way back to all of them. */
export function JobRelated({ n, job, jobs }: JobRelatedProps) {
  const title = !jobs.length
    ? "That’s every opening, *for now.*"
    : jobs.every((j) => inDepartment(j, job.department))
      ? `More roles in *${job.department}.*`
      : "More *open roles.*";
  return (
    <RevealSection className="relative section-y" aria-labelledby="jrel-h">
      <div className="wrap">
        <SectionHead n={n} label="Keep exploring" titleId="jrel-h" title={<Accent text={title} />} className={jobs.length ? undefined : "mb-0"}>
          <div data-reveal>
            <ButtonLink href="/careers#open-positions" label="Explore all openings" size="sm" />
          </div>
        </SectionHead>
        {jobs.length ? (
          <div className="grid grid-cols-3 gap-[clamp(16px,2vw,28px)] max-lg:grid-cols-2 max-sm:grid-cols-1">
            {jobs.map((j) => (
              <JobCard key={j.id} job={j} />
            ))}
          </div>
        ) : null}
      </div>
    </RevealSection>
  );
}
