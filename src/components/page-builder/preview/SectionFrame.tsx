import { PreviewBoundary } from "./PreviewBoundary";
import type { SectionFrameProps } from "@/types/editor";

/** Marks a section in the preview without adding a box, so the page's layout is exactly the live one. */
export function SectionFrame({ id, children }: SectionFrameProps) {
  return (
    <div data-section-id={id} className="contents">
      <PreviewBoundary>{children}</PreviewBoundary>
    </div>
  );
}
