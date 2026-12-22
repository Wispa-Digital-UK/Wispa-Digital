import type { CaseSectionBodyProps } from "@/types/site";
import { CaseCompare } from "./CaseCompare";
import { CaseFilms } from "./CaseFilms";
import { CaseGallery } from "./CaseGallery";
import { CasePrinciples } from "./CasePrinciples";
import { CaseSplit } from "./CaseSplit";

/** Renders one chapter with the component for its type. */
export function CaseSectionBody({ section }: CaseSectionBodyProps) {
  switch (section.type) {
    case "principles":
      return <CasePrinciples settings={section.settings} />;
    case "split":
      return <CaseSplit settings={section.settings} />;
    case "gallery":
      return <CaseGallery settings={section.settings} />;
    case "compare":
      return <CaseCompare settings={section.settings} />;
    case "film":
      return <CaseFilms settings={section.settings} />;
  }
}
