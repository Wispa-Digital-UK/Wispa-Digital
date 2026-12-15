import { Breadcrumb } from "@/components/site/Breadcrumb";
import { ButtonLink } from "@/components/site/ButtonLink";
import { introDelay } from "@/lib/intro";
import { cn } from "@/lib/utils";
import type { JobProps } from "@/types/site";
import { JobMeta } from "./JobMeta";

/** The top of a job's page: the breadcrumb, title, summary, badges and dates. The entrance is CSS, so the title needs no script to appear. */
export function JobIntro({ job }: JobProps) {
  return (
    <header>
      <Breadcrumb parent={{ href: "/careers", label: "Careers" }} current={job.title} className="animate-lift" />
      <h1
        id="page-title"
        className={cn(
          "type-display mt-[clamp(28px,3.4vh,40px)] -mb-[0.14em] overflow-y-clip pb-[0.14em] text-balance",
          job.title.length > 32 ? "text-[clamp(36px,3.8vw,60px)] leading-[1.02] tracking-[-0.04em]" : "text-[clamp(44px,4.8vw,78px)] leading-[0.98] tracking-[-0.045em]",
        )}
      >
        <span className="block origin-bottom-left animate-rise" style={introDelay(0.08)}>
          {job.title}
        </span>
      </h1>
      <p className="type-lead mt-[clamp(20px,2.6vh,30px)] max-w-[34em] animate-lift" style={introDelay(0.16)}>
        {job.summary}
      </p>
      <div className="mt-7 animate-lift" style={introDelay(0.22)}>
        <JobMeta job={job} />
      </div>
      <ButtonLink href="#apply" label="Apply now" className="mt-8 animate-lift lg:hidden" style={introDelay(0.28)} />
    </header>
  );
}
