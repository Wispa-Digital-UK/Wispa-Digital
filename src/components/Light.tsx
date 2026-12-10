import type { ChildrenProps } from "@/types/common";

/** A white band between dark sections. Its background opens out to full width as it arrives (see MotionKit). */
export default function Light({ children }: ChildrenProps) {
  return (
    <div data-band="light" className="theme-light relative isolate text-fg">
      <div data-band-bg aria-hidden="true" className="pointer-events-none absolute inset-0 -z-1 bg-canvas" />
      {children}
    </div>
  );
}
