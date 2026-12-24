"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { EditableDocument, PreviewSurfaceProps } from "@/types/editor";
import type { EditorMessage, PreviewMessage } from "@/types/page-builder";
import { PreviewOutline } from "./PreviewOutline";

const NAV_OFFSET = 72;

const sectionIdAt = (target: EventTarget | null) =>
  target instanceof Element ? (target.closest<HTMLElement>("[data-section-id]")?.dataset.sectionId ?? null) : null;

/** Scrolls a section into view. False when it isn't on the page (yet). */
function scrollToSection(id: string): boolean {
  const first = window.document.querySelector(`[data-section-id="${CSS.escape(id)}"] > *`);
  if (first) window.scrollTo({ top: first.getBoundingClientRect().top + window.scrollY - NAV_OFFSET, behavior: "smooth" });
  return first !== null;
}

/**
 * The page inside the editor's preview iframe. `children` draws whatever document the editor sends; this
 * outlines the section under the pointer, and tells the editor which section was clicked. Links and forms don't
 * go anywhere here (a double click on a link opens its customizer), but buttons (accordions, carousels) still work.
 */
export function PreviewSurface<D extends EditableDocument>({ initial, label, children }: PreviewSurfaceProps<D>) {
  const [document, setDocument] = useState(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  /** The last section clicked here. The editor's focus message that follows doesn't scroll, so a double click keeps its target. */
  const clicked = useRef<string | null>(null);
  /** The selected section while it isn't drawn: just added, or still empty. */
  const awaited = useRef<string | null>(null);
  // Drawn again only when the document changes, not as the pointer moves over it.
  const page = useMemo(() => children(document), [children, document]);
  const labelOf = (id: string | null) => {
    const section = document.sections.find((s) => s.id === id);
    return section ? label(section) : "";
  };

  useEffect(() => {
    const parent = window.parent;
    if (parent === window) return; // opened on its own, not in the editor
    const post = (message: PreviewMessage) => parent.postMessage(message, window.location.origin);

    const onMessage = (event: MessageEvent<EditorMessage<D>>) => {
      if (event.origin !== window.location.origin || event.source !== parent) return;
      const message = event.data;
      if (message?.type === "wispa:document") setDocument(message.document);
      if (message?.type === "wispa:focus") {
        setSelected(message.id);
        const inView = message.id === null || message.id === clicked.current;
        awaited.current = inView || scrollToSection(message.id!) ? null : message.id;
        clicked.current = null;
      }
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("a[href]")) event.preventDefault();
      const id = sectionIdAt(target);
      if (id) {
        clicked.current = id;
        setSelected(id);
        post({ type: "wispa:select", id });
      }
    };
    const onDoubleClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (link) post({ type: "wispa:open", path: new URL(link.href).pathname, client: link.closest<HTMLElement>("[data-client]")?.dataset.client });
    };
    const onSubmit = (event: SubmitEvent) => event.preventDefault();
    const onOver = (event: PointerEvent) => setHovered(sectionIdAt(event.target));
    const onLeave = () => setHovered(null);

    window.addEventListener("message", onMessage);
    window.addEventListener("click", onClick, true);
    window.addEventListener("dblclick", onDoubleClick);
    window.addEventListener("submit", onSubmit, true);
    window.addEventListener("pointerover", onOver);
    window.document.documentElement.addEventListener("pointerleave", onLeave);
    post({ type: "wispa:preview-ready" });
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("dblclick", onDoubleClick);
      window.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("pointerover", onOver);
      window.document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  useEffect(() => {
    if (awaited.current && scrollToSection(awaited.current)) awaited.current = null;
  }, [document]);

  return (
    <>
      <main id="main">{page}</main>
      {hovered !== selected ? <PreviewOutline id={hovered} label={labelOf(hovered)} variant="hover" version={document} /> : null}
      <PreviewOutline id={selected} label={labelOf(selected)} variant="selected" version={document} />
    </>
  );
}
