import type { CSSProperties } from "react";
import { Arrow } from "@/components/icons";
import { Accent } from "@/components/site/Accent";
import { SiteLink } from "@/components/site/SiteLink";
import { AmbientVideo } from "@/components/ui/AmbientVideo";
import { ISF_HOMEPAGE_FILM } from "@/lib/case-pages";
import type { CaseFeatureProps } from "@/types/site";

/*
 * The film fills 75% of the frame's width, so its drawing grid is carried out to the frame's edges in CSS.
 * The film is 1200 px wide at 75cqw, so one film pixel is 1/16 cqw: cells are 54 px, every fifth line heavier.
 */
const drawingGrid: CSSProperties = {
  backgroundColor: "#eeeae2",
  backgroundImage:
    "linear-gradient(90deg, #d6d2cb 2px, transparent 2px), linear-gradient(#d6d2cb 2px, transparent 2px), " +
    "linear-gradient(90deg, #e2ded6 1px, transparent 1px), linear-gradient(#e2ded6 1px, transparent 1px)",
  backgroundSize: "16.875cqw 16.875cqw, 16.875cqw 16.875cqw, 3.375cqw 3.375cqw, 3.375cqw 3.375cqw",
  backgroundPosition: "23.75cqw 0, 0 8.525cqw, 13.625cqw 0, 0 1.775cqw",
};

/** The case-studies hub's one featured case study: Interior Shop Fitters' homepage film over its client, title and departments. */
export function CaseFeature({ client, kind, caseTitle, tags, caseHref }: CaseFeatureProps) {
  return (
    <article className="min-w-0" data-reveal>
      <SiteLink
        href={caseHref}
        className="group relative block overflow-hidden rounded-[26px] bg-surface shadow-[inset_0_0_0_1px_var(--line),var(--shadow)] transition-[translate,box-shadow] duration-700 ease-out-expo hover:-translate-y-1.5 hover:shadow-[inset_0_0_0_1px_var(--accent),var(--shadow)] focus-visible:-translate-y-1.5 focus-visible:shadow-[inset_0_0_0_1px_var(--accent),var(--shadow)]"
      >
        <div className="@container relative aspect-[2/1] overflow-hidden max-sm:aspect-[10/7]" data-cursor="View">
          <div
            className="absolute inset-0 transition-transform duration-[1100ms] ease-out-expo group-hover:scale-[1.03] group-focus-visible:scale-[1.03]"
            style={drawingGrid}
          >
            <AmbientVideo
              src={ISF_HOMEPAGE_FILM}
              type="video/mp4"
              preload="auto"
              title={`${client} homepage, scrolling through the website design`}
              className="absolute top-[-1.7%] left-[12.5%] aspect-[10/7] w-[75%] max-w-none max-sm:inset-0 max-sm:aspect-auto max-sm:size-full max-sm:object-cover"
            />
          </div>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-10 gap-y-5 py-[clamp(22px,2.4vw,34px)] pr-[clamp(22px,3.8vw,72px)] pl-[clamp(22px,2.4vw,34px)] max-md:grid-cols-1">
          <div className="grid min-w-0 gap-4">
            <p className="flex flex-wrap gap-x-5 gap-y-2 text-[11.5px] leading-[1.3] font-semibold tracking-[0.16em] text-muted uppercase">
              <span className="text-accent">{client}</span>
              <span>{kind}</span>
            </p>
            <h3 className="font-display text-[clamp(24px,2.1vw,40px)] leading-[1.12] font-bold tracking-[-0.03em] text-balance [&_em]:text-fg-2 [&_em]:not-italic">
              <Accent text={caseTitle} />
            </h3>
          </div>
          <div className="flex items-center gap-9 max-md:justify-between">
            {tags.length ? (
              <ul className="flex flex-wrap gap-1.5" aria-label="Departments">
                {tags.map((tag) => (
                  <li key={tag.label} className="inline-flex h-6.5 items-center rounded-full bg-surface-2 px-2.5 text-[12.5px] text-fg-2">
                    {tag.label}
                  </li>
                ))}
              </ul>
            ) : null}
            <i
              className="grid size-14 shrink-0 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] transition-[background-color,color,rotate] duration-600 ease-out-expo group-hover:rotate-45 group-hover:bg-accent group-hover:text-accent-ink group-focus-visible:rotate-45 group-focus-visible:bg-accent group-focus-visible:text-accent-ink [&_svg]:size-3.5 max-md:ml-auto"
              aria-hidden="true"
            >
              <Arrow />
            </i>
          </div>
        </div>
      </SiteLink>
    </article>
  );
}
