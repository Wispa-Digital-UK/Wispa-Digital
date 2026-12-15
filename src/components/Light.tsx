import type { LightProps } from "@/types/site";

/** A white band between dark sections. Its background opens out to full width as it arrives (see MotionKit); a band at the top of the page is full width from the start. */
export default function Light({ children, top = false }: LightProps) {
  return (
    <div data-band="light" data-band-top={top || undefined} className="theme-light relative isolate text-fg">
      <div data-band-bg aria-hidden="true" className="pointer-events-none absolute inset-0 -z-1 bg-canvas" />
      {children}
    </div>
  );
}
