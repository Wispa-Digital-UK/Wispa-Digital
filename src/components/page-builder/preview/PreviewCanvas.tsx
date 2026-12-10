"use client";

import { useEffect, useMemo, useState } from "react";
import { PageSections } from "@/components/page-builder/PageSections";
import { SectionCollectionsProvider } from "@/components/page-builder/SectionCollectionsProvider";
import { sectionDefinition, sectionRuns } from "@/lib/page-builder";
import type { PreviewCanvasProps } from "@/types/editor";
import type { EditorMessage, PageDocument, PreviewMessage } from "@/types/page-builder";
import { allSections } from "./all-sections";
import { PreviewOutline } from "./PreviewOutline";
import { SectionFrame } from "./SectionFrame";

const NAV_OFFSET = 72;

const sectionIdAt = (target: EventTarget | null) =>
  target instanceof Element ? (target.closest<HTMLElement>("[data-section-id]")?.dataset.sectionId ?? null) : null;

/**
 * The page inside the editor's preview iframe. It renders whatever document the editor sends,
 * outlines the section under the pointer, and tells the editor which section was clicked.
 * Links and forms don't go anywhere here, but buttons (accordions, carousels) still work.
 */
export function PreviewCanvas({ initial, collections }: PreviewCanvasProps) {
  const [document, setDocument] = useState<PageDocument>(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const runs = useMemo(() => sectionRuns(document), [document]);
  const label = (id: string | null) => {
    const section = document.sections.find((s) => s.id === id);
    return section ? sectionDefinition(section.type).label : "";
  };

  useEffect(() => {
    const parent = window.parent;
    if (parent === window) return; // opened on its own, not in the editor
    const post = (message: PreviewMessage) => parent.postMessage(message, window.location.origin);

    const onMessage = (event: MessageEvent<EditorMessage>) => {
      if (event.origin !== window.location.origin || event.source !== parent) return;
      const message = event.data;
      if (message?.type === "wispa:document") setDocument(message.document);
      if (message?.type === "wispa:focus") {
        setSelected(message.id);
        const first = message.id && window.document.querySelector(`[data-section-id="${CSS.escape(message.id)}"] > *`);
        if (first) window.scrollTo({ top: first.getBoundingClientRect().top + window.scrollY - NAV_OFFSET, behavior: "smooth" });
      }
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("a[href]")) event.preventDefault();
      const id = sectionIdAt(target);
      if (id) {
        setSelected(id);
        post({ type: "wispa:select", id });
      }
    };
    const onSubmit = (event: SubmitEvent) => event.preventDefault();
    const onOver = (event: PointerEvent) => setHovered(sectionIdAt(event.target));
    const onLeave = () => setHovered(null);

    window.addEventListener("message", onMessage);
    window.addEventListener("click", onClick, true);
    window.addEventListener("submit", onSubmit, true);
    window.addEventListener("pointerover", onOver);
    window.document.documentElement.addEventListener("pointerleave", onLeave);
    post({ type: "wispa:preview-ready" });
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("pointerover", onOver);
      window.document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <>
      <main id="main">
        <SectionCollectionsProvider value={collections}>
          <PageSections runs={runs} components={allSections} frame={SectionFrame} />
        </SectionCollectionsProvider>
      </main>
      {hovered !== selected ? <PreviewOutline id={hovered} label={label(hovered)} variant="hover" version={document} /> : null}
      <PreviewOutline id={selected} label={label(selected)} variant="selected" version={document} />
    </>
  );
}
