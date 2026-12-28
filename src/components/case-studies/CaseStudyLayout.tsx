import { Fragment, type ReactNode } from "react";
import Light from "@/components/Light";
import Contact from "@/components/sections/Contact";
import { caseChapters } from "@/lib/case-pages";
import { groupCaseSections, padNumber } from "@/lib/case-sections";
import type { CaseBandTone } from "@/types/case-sections";
import type { CaseStudyLayoutProps } from "@/types/site";
import { CaseBand } from "./CaseBand";
import { CaseDeliverables } from "./CaseDeliverables";
import { CaseExtras } from "./CaseExtras";
import { CaseHero } from "./CaseHero";
import { CaseMotion } from "./CaseMotion";
import { CaseNext } from "./CaseNext";
import { CaseSectionBody } from "./sections/CaseSectionBody";

/** Light bands sit in <Light>; dark ones on the page as they are. */
const toned = (tone: CaseBandTone, band: ReactNode) => (tone === "light" ? <Light>{band}</Light> : band);

/**
 * The case study page template, laid out from the case study's own content: the hero, its written story (when it
 * has one), the chapters built in the admin as alternating light and dark bands, what we made, the next case study
 * and the contact band. Numbering runs on through every band. The customizer's preview passes a `frame` to mark each section.
 */
export function CaseStudyLayout({ item, departments, next, contact, frame: Frame }: CaseStudyLayoutProps) {
  const framed = (id: string, section: ReactNode) => (Frame ? <Frame id={id}>{section}</Frame> : section);
  const story = caseChapters(item);
  const hasStory = Boolean(item.metrics.length || story.length || item.gallery.length);
  const groups = groupCaseSections(item.sections, hasStory ? 2 : 1);

  let n = groups.length + (hasStory ? 1 : 0);
  const deliverablesN = item.scope.length ? padNumber(++n) : null;
  const nextN = next ? padNumber(++n) : null;
  const contactN = padNumber(++n);
  const workHref = hasStory ? "#chapter-01" : groups[0] ? `#${groups[0].id}` : deliverablesN ? "#deliverables" : null;

  return (
    <>
      {framed("hero", <CaseHero item={item} departments={departments} workHref={workHref} />)}
      {hasStory
        ? framed(
            "story",
            toned(
              "light",
              <CaseBand id="chapter-01" n="01" head={{ label: "The story", title: "The brief, the work, *the results.*", lead: "" }}>
                <CaseExtras item={item} chapters={story} />
              </CaseBand>,
            ),
          )
        : null}
      {groups.map((group) => (
        <Fragment key={group.id}>
          {/* The band belongs to the chapter that opens it; the ones that continue it have their own frame inside. */}
          {framed(
            group.sections[0].id,
            toned(
              group.tone,
              <CaseBand id={group.id} n={group.n} head={group.head}>
                {group.sections.map((section, index) => {
                  const body = <CaseSectionBody section={section} />;
                  return <Fragment key={section.id}>{index ? framed(section.id, body) : body}</Fragment>;
                })}
              </CaseBand>,
            ),
          )}
        </Fragment>
      ))}
      {deliverablesN ? framed("deliverables", <CaseDeliverables n={deliverablesN} item={item} departments={departments} />) : null}
      {next && nextN ? <CaseNext n={nextN} item={next} /> : null}
      <Contact n={contactN} content={contact} />
      <CaseMotion />
    </>
  );
}
