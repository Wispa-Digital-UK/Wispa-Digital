/** True on devices with a mouse or trackpad, where hover effects and a custom cursor make sense. */
export const hasFinePointer = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export const isViewportBelow = (width: number) => window.matchMedia(`(max-width: ${width}px)`).matches;

/** True inside the admin editor's live preview, where the page is edited rather than browsed (set by the layout's intro script). */
export const isPreview = () => typeof document !== "undefined" && document.documentElement.hasAttribute("data-preview");

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
