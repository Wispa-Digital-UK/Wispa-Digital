"use client";

import { PageSections } from "@/components/page-builder/PageSections";
import { SectionCollectionsProvider } from "@/components/page-builder/SectionCollectionsProvider";
import { sectionDefinition, sectionRuns } from "@/lib/page-builder";
import type { PreviewCanvasProps } from "@/types/editor";
import { allSections } from "./all-sections";
import { PreviewSurface } from "./PreviewSurface";
import { SectionFrame } from "./SectionFrame";

/** A website page inside the editor's preview: its sections, drawn from the document being edited. */
export function PreviewCanvas({ initial, collections }: PreviewCanvasProps) {
  return (
    <PreviewSurface initial={initial} label={(section) => sectionDefinition(section.type).label}>
      {(document) => (
        <SectionCollectionsProvider value={collections}>
          <PageSections runs={sectionRuns(document)} components={allSections} frame={SectionFrame} />
        </SectionCollectionsProvider>
      )}
    </PreviewSurface>
  );
}
