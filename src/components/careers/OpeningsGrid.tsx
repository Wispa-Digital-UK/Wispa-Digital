"use client";

import { useRef, useState } from "react";
import { Accent } from "@/components/site/Accent";
import { ButtonLink } from "@/components/site/ButtonLink";
import { EmptyState } from "@/components/site/EmptyState";
import { FilterPills } from "@/components/site/FilterPills";
import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import { TextButton } from "@/components/site/TextButton";
import { TextLink } from "@/components/site/TextLink";
import { useFilterReveal } from "@/hooks/useFilterReveal";
import { departmentFilters, inDepartment } from "@/lib/careers";
import { CAREERS_MAILTO } from "@/lib/contact";
import type { OpeningsGridProps } from "@/types/site";
import { JobCard } from "./JobCard";

const ALL = "All";

/**
 * The open positions, two to a row, filtered by department. The page's own departments always show as filters,
 * so one can come up empty; that, and having no open roles at all, each get a way to send a CV instead.
 */
export function OpeningsGrid({ n, content, jobs }: OpeningsGridProps) {
  const [filter, setFilter] = useState(ALL);
  const list = useRef<HTMLDivElement>(null);
  useFilterReveal(list, filter);

  const shown = filter === ALL ? jobs : jobs.filter((job) => inDepartment(job, filter));
  const options = [{ label: ALL, count: jobs.length }, ...departmentFilters(content.departments.map((d) => d.name), jobs)];

  return (
    <RevealSection id="open-positions" className="relative section-y" aria-labelledby="open-h">
      <div className="wrap">
        <SectionHead n={n} label={content.label} titleId="open-h" title={<Accent text={content.title} />}>
          {content.lead ? (
            <p className="type-lead" data-reveal>
              {content.lead}
            </p>
          ) : null}
        </SectionHead>

        {jobs.length ? (
          <>
            <FilterPills label="Filter roles by department" options={options} value={filter} onChange={setFilter} />
            <p className="sr-only" aria-live="polite">{`Showing ${shown.length} role${shown.length === 1 ? "" : "s"}`}</p>
            <div ref={list}>
              {shown.length ? (
                <div className="grid grid-cols-2 gap-[clamp(16px,2vw,28px)] max-md:grid-cols-1">
                  {shown.map((job) => (
                    <JobCard key={job.id} job={job} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title={<Accent text={`No ${filter} roles *open right now.*`} />}
                  text="New roles open through the year. Send us your CV and we’ll be in touch when something in this team fits."
                >
                  <ButtonLink href={CAREERS_MAILTO} label="Send us your CV" size="sm" />
                  <TextButton label="Show all roles" onClick={() => setFilter(ALL)} />
                </EmptyState>
              )}
            </div>
          </>
        ) : (
          <EmptyState
            title={<Accent text="No open roles *right now.*" />}
            text="We hire through the year. Send us your CV and a note on what you do best, and we’ll get in touch when something fits."
          >
            <ButtonLink href={CAREERS_MAILTO} label="Send us your CV" size="sm" />
            <TextLink href="/careers/apply" label="Send a general application" />
          </EmptyState>
        )}
      </div>
    </RevealSection>
  );
}
