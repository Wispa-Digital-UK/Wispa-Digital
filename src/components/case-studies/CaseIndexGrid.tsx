"use client";

import { useRef, useState } from "react";
import { Accent } from "@/components/site/Accent";
import { ButtonLink } from "@/components/site/ButtonLink";
import { EmptyState } from "@/components/site/EmptyState";
import { FilterPills } from "@/components/site/FilterPills";
import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import { TextButton } from "@/components/site/TextButton";
import { useFilterReveal } from "@/hooks/useFilterReveal";
import { isTaggedWith } from "@/lib/service-pages";
import type { CaseIndexGridProps } from "@/types/site";
import { CaseCard } from "./CaseCard";

const ALL = "All";

/** The case-studies hub: department filters over a grid of case-study cards. */
export function CaseIndexGrid({ n, content, cases, filters }: CaseIndexGridProps) {
  const [filter, setFilter] = useState(ALL);
  const grid = useRef<HTMLDivElement>(null);

  const shown = filter === ALL ? cases : cases.filter((c) => isTaggedWith(c, filter));
  const department = filters.find((f) => f.label === filter);
  const options = [{ label: ALL, count: cases.length }, ...filters.map((f) => ({ label: f.label, count: cases.filter((c) => isTaggedWith(c, f.label)).length }))];

  useFilterReveal(grid, filter);

  return (
    <RevealSection className="relative section-y" aria-labelledby="cindex-h">
      <div className="wrap">
        <SectionHead n={n} label={content.label} titleId="cindex-h" title={<Accent text={content.title} />}>
          {content.lead ? (
            <p className="type-lead" data-reveal>
              {content.lead}
            </p>
          ) : null}
        </SectionHead>

        <FilterPills label="Filter case studies by department" options={options} value={filter} onChange={setFilter} />
        <p className="sr-only" aria-live="polite">
          {shown.length ? `Showing ${shown.length} case ${shown.length === 1 ? "study" : "studies"}` : `No case studies for ${filter} yet`}
        </p>

        <div ref={grid}>
          {shown.length ? (
            <div className="grid grid-cols-2 gap-[clamp(16px,2vw,28px)] max-sm:grid-cols-1">
              {shown.map((item) => (
                <CaseCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <EmptyState
              title={`No ${filter} case study published yet.`}
              text={`We haven’t published a case study for ${filter} yet. See what the department covers, or ask us for relevant examples.`}
            >
              {department ? <ButtonLink href={department.href} label={`Explore ${department.label}`} size="sm" /> : null}
              <TextButton label="Show all case studies" onClick={() => setFilter(ALL)} />
            </EmptyState>
          )}
        </div>
      </div>
    </RevealSection>
  );
}
