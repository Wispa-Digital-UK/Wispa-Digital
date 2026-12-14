import Link from "next/link";
import { ButtonLink } from "@/components/site/ButtonLink";
import { Eyebrow } from "@/components/site/Eyebrow";
import { RevealSection } from "@/components/site/RevealSection";
import { externalHref } from "@/lib/url";
import type { CaseStoryProps } from "@/types/site";
import { CaseExtras } from "./CaseExtras";

const fact = "border-b border-line-2 py-4";
const term = "mb-2.5 text-[11.5px] leading-none font-semibold tracking-[0.16em] text-muted uppercase";
const tag = "inline-flex h-7.5 items-center rounded-full px-3 text-[13.5px] leading-none font-medium text-fg-2 shadow-[inset_0_0_0_1px_var(--line-2)]";

/** A case study's engagement: client, engagement and departments beside the numbered scope of work, then anything more it has. */
export function CaseStory({ n, item, departments, chapters }: CaseStoryProps) {
  return (
    <RevealSection className="relative section-y" aria-labelledby="cstory-h">
      <div className="wrap grid grid-cols-[minmax(240px,0.36fr)_minmax(0,1fr)] items-start gap-[clamp(32px,6vw,110px)] max-lg:grid-cols-1">
        <aside className="sticky top-30 grid justify-items-start gap-7 max-lg:static" data-reveal>
          <dl className="w-full border-t border-line-2">
            <div className={fact}>
              <dt className={term}>Client</dt>
              <dd className="text-[16.5px]">{item.clientName}</dd>
            </div>
            {item.engagement ? (
              <div className={fact}>
                <dt className={term}>Engagement</dt>
                <dd className="text-[16.5px]">{item.engagement}</dd>
              </div>
            ) : null}
            {departments.length ? (
              <div className={fact}>
                <dt className={term}>Departments</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {departments.map((d) =>
                    d.href ? (
                      <Link
                        key={d.label}
                        href={d.href}
                        className={`${tag} transition-[background-color,color,box-shadow] duration-300 hover:bg-accent hover:text-accent-ink hover:shadow-none`}
                      >
                        {d.label}
                      </Link>
                    ) : (
                      <span key={d.label} className={tag}>
                        {d.label}
                      </span>
                    ),
                  )}
                </dd>
              </div>
            ) : null}
            {item.projectUrl ? (
              <div className={fact}>
                <dt className={term}>Live site</dt>
                <dd className="text-[16.5px]">
                  <a href={externalHref(item.projectUrl)} target="_blank" rel="noreferrer noopener" className="underline decoration-line-2 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent">
                    {item.projectUrl.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                  </a>
                </dd>
              </div>
            ) : null}
          </dl>
          <ButtonLink href="/contact" label="Discuss a similar project" size="sm" />
        </aside>
        <div>
          <Eyebrow n={n} data-reveal>
            The engagement
          </Eyebrow>
          <h2 className="type-h2 mt-6 mb-[clamp(32px,4vw,56px)]" id="cstory-h">
            What we <em>worked on.</em>
          </h2>
          {item.scope.length ? (
            <ol className="border-t border-line-2" aria-label="Scope of work">
              {item.scope.map((s, i) => (
                <li
                  key={s}
                  className="grid grid-cols-[64px_minmax(0,1fr)] items-baseline gap-4 border-b border-line-2 py-[clamp(20px,2.4vw,30px)] max-sm:grid-cols-[44px_minmax(0,1fr)]"
                  data-reveal
                >
                  <span className="text-[13px] leading-none font-semibold tracking-[0.1em] text-accent">{String(i + 1).padStart(2, "0")}</span>
                  <b className="font-display text-[clamp(24px,2.4vw,40px)] leading-[1.08] font-bold tracking-[-0.035em]">{s}</b>
                </li>
              ))}
            </ol>
          ) : (
            <p className="type-lead max-w-[34em]" data-reveal>
              {item.summary}
            </p>
          )}
        </div>
      </div>
      <CaseExtras item={item} chapters={chapters} />
    </RevealSection>
  );
}
