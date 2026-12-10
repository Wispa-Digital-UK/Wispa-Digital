"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * True while a sideways-scrolling element has content hidden past its right edge (e.g. under a pinned column).
 * `mounted` re-attaches the watchers when the element appears (it isn't rendered while a list is empty).
 */
export function useOverflowRight(ref: RefObject<HTMLElement | null>, mounted = true): boolean {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!mounted || !element) return;
    const update = () => setHidden(element.scrollLeft + element.clientWidth < element.scrollWidth - 1);
    update();
    element.addEventListener("scroll", update, { passive: true });
    // The content changes width with paging and search, the box with the window.
    const observer = new ResizeObserver(update);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [ref, mounted]);

  return hidden;
}
