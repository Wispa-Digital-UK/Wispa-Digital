"use client";

import { useRef, useState } from "react";
import { Accent } from "@/components/site/Accent";
import { ButtonLink } from "@/components/site/ButtonLink";
import { EmptyState } from "@/components/site/EmptyState";
import { FilterPills } from "@/components/site/FilterPills";
import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import { TextLink } from "@/components/site/TextLink";
import { useFilterReveal } from "@/hooks/useFilterReveal";
import { postCategory } from "@/lib/blog";
import { isTaggedWith } from "@/lib/service-pages";
import { cardGridClasses } from "@/lib/site-classes";
import type { BlogIndexGridProps } from "@/types/site";
import { PostCard } from "./PostCard";

const ALL = "All";

/**
 * The blog hub's list: the newest post featured across the top, the rest two to a row. The filters offer only
 * departments that have posts, so a filter never comes up empty; with nothing published, it says so instead.
 */
export function BlogIndexGrid({ n, content, posts, departments }: BlogIndexGridProps) {
  const [filter, setFilter] = useState(ALL);
  const grid = useRef<HTMLDivElement>(null);
  useFilterReveal(grid, filter);

  if (!posts.length) {
    return (
      <RevealSection className="relative section-y" aria-labelledby="bindex-h">
        <div className="wrap">
          <EmptyState
            wide
            titleId="bindex-h"
            title={<Accent text="First articles, *coming soon.*" />}
            text="We’re writing practical guides on Shopify, design, content, SEO and AI. Until they’re published, the services pages cover how we work, and we’re always happy to answer a question directly."
          >
            <ButtonLink href="/services" label="Explore services" size="sm" />
            <TextLink href="/contact" label="Ask us a question" />
          </EmptyState>
        </div>
      </RevealSection>
    );
  }

  const shown = filter === ALL ? posts : posts.filter((p) => isTaggedWith(p, filter));
  const options = [
    { label: ALL, count: posts.length },
    ...departments.map((d) => ({ label: d.label, count: posts.filter((p) => isTaggedWith(p, d.label)).length })).filter((o) => o.count > 0),
  ];

  return (
    <RevealSection className="relative section-y" aria-labelledby="bindex-h">
      <div className="wrap">
        <SectionHead n={n} label={content.label} titleId="bindex-h" title={<Accent text={content.title} />}>
          {content.lead ? (
            <p className="type-lead" data-reveal>
              {content.lead}
            </p>
          ) : null}
        </SectionHead>

        {options.length > 2 ? <FilterPills label="Filter articles by department" options={options} value={filter} onChange={setFilter} /> : null}
        <p className="sr-only" aria-live="polite">{`Showing ${shown.length} article${shown.length === 1 ? "" : "s"}`}</p>

        <div ref={grid} className={cardGridClasses}>
          {shown.map((post, i) => (
            <PostCard key={post.id} post={post} category={postCategory(post, departments)} feature={i === 0} />
          ))}
        </div>
      </div>
    </RevealSection>
  );
}
