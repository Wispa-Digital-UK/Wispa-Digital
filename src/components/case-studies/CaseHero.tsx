import { Accent } from "@/components/site/Accent";
import { Breadcrumb } from "@/components/site/Breadcrumb";
import { ButtonLink } from "@/components/site/ButtonLink";
import { TextLink } from "@/components/site/TextLink";
import { introDelay } from "@/lib/intro";
import type { CaseHeroProps } from "@/types/site";
import { CaseFacts } from "./CaseFacts";
import { CaseHeroMedia } from "./CaseHeroMedia";
import { CaseRuleLabel } from "./CaseRuleLabel";

/**
 * The top of a case study page: the kind of work, a full-width headline, the summary beside the actions, then
 * the hero film with its figure label, caption and facts. The entrance is CSS, so nothing waits on a script.
 */
export function CaseHero({ item, departments, workHref }: CaseHeroProps) {
  return (
    <section
      aria-labelledby="page-title"
      className="relative isolate overflow-hidden pt-[clamp(150px,18vh,200px)] pb-[clamp(90px,10vw,170px)] before:absolute before:inset-0 before:-z-2 before:bg-[radial-gradient(55%_45%_at_80%_18%,var(--glow),transparent_70%)] max-lg:pt-32.5"
    >
      <div className="wrap">
        <Breadcrumb parent={{ href: "/case-studies", label: "Case studies" }} current={item.clientName} className="mb-[clamp(40px,5.4vw,84px)] animate-lift" />
        <p className="type-label animate-lift leading-[1.4] text-accent" style={introDelay(0.05)}>
          {item.engagement || "Case study"}
        </p>
        <h1
          id="page-title"
          className="type-display mt-[clamp(18px,2vw,28px)] -mb-[0.14em] max-w-[15.5em] overflow-y-clip pb-[0.14em] text-[clamp(42px,6.5vw,124px)] leading-[0.98] tracking-[-0.05em] text-balance"
        >
          <span className="block origin-bottom-left animate-rise" style={introDelay(0.1)}>
            <Accent text={item.title} />
          </span>
        </h1>

        <div className="mt-[clamp(36px,5vw,76px)] grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-16 gap-y-9 max-lg:grid-cols-1">
          <p className="type-lead max-w-[33em] animate-lift" style={introDelay(0.2)}>
            {item.summary}
          </p>
          <div className="flex animate-lift flex-wrap items-center gap-x-9 gap-y-5" style={introDelay(0.28)}>
            <ButtonLink href="/contact" label={item.ctaLabel || "Start a project"} />
            {workHref ? <TextLink href={workHref} label="See the work" arrow="s" /> : null}
          </div>
        </div>

        <div className="mt-[clamp(56px,7vw,116px)] grid grid-cols-[minmax(0,2.15fr)_minmax(300px,1fr)] gap-[clamp(28px,3.4vw,60px)] max-lg:grid-cols-1">
          <figure className="min-w-0 animate-lift" style={introDelay(0.34)} aria-label={item.heroFigure || `${item.clientName}, from the project`}>
            <CaseHeroMedia item={item} />
          </figure>
          <aside className="flex min-w-0 animate-lift flex-col gap-[clamp(28px,3vw,48px)]" style={introDelay(0.42)} aria-label="Project facts">
            {item.heroFigure ? <CaseRuleLabel>{item.heroFigure}</CaseRuleLabel> : null}
            {item.heroCaption ? <p className="my-auto max-w-[30em] text-[clamp(16.5px,1.15vw,20px)] leading-[1.6] text-fg-2">{item.heroCaption}</p> : null}
            <CaseFacts item={item} departments={departments} className="mt-auto" />
          </aside>
        </div>
      </div>
    </section>
  );
}
