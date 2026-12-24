"use client";

import { CaseStudyLayout } from "@/components/case-studies/CaseStudyLayout";
import { caseDocument, caseSectionLabel, previewCaseStudy } from "@/lib/case-document";
import { caseDepartments, nextCaseStudy } from "@/lib/case-pages";
import type { CasePreviewCanvasProps } from "@/types/case-editor";
import { PreviewSurface } from "./PreviewSurface";
import { SectionFrame } from "./SectionFrame";

/** A case study inside its customizer's preview: the live page's own layout, drawn from the document being edited. */
export function CasePreviewCanvas({ item, cases, services, contact }: CasePreviewCanvasProps) {
  return (
    <PreviewSurface initial={caseDocument(item)} label={caseSectionLabel}>
      {(document) => {
        const edited = previewCaseStudy(item, document);
        return (
          <CaseStudyLayout
            item={edited}
            departments={caseDepartments(edited, services)}
            next={nextCaseStudy(cases, item.slug)}
            contact={contact}
            frame={SectionFrame}
          />
        );
      }}
    </PreviewSurface>
  );
}
