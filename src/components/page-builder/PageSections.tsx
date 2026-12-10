import { Fragment } from "react";
import Light from "@/components/Light";
import type { PageSectionsProps, SectionComponent, SectionType } from "@/types/page-builder";

/**
 * Renders a page's sections in order. Light runs share one white band, as the pages were designed.
 * Used by the public pages (server) and by the editor's live preview (client).
 */
export function PageSections({ runs, components, frame: Frame }: PageSectionsProps) {
  return runs.map((run) => {
    const sections = run.sections.map(({ id, type, n, content }) => {
      const Section = components[type] as SectionComponent<SectionType> | undefined;
      if (!Section) return null;
      const section = <Section n={n} content={content as never} />;
      return Frame ? <Frame key={id} id={id}>{section}</Frame> : <Fragment key={id}>{section}</Fragment>;
    });
    const key = run.sections[0].id;
    return run.tone === "light" ? <Light key={key}>{sections}</Light> : <Fragment key={key}>{sections}</Fragment>;
  });
}
