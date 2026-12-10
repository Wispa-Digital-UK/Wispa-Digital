"use client";

import { useEffect, useState, type RefObject } from "react";

/** Centre of the sidebar's header row, where the button rests when no nav item is open or hovered. */
const HEADER_Y = 48;
const NAV_LINK = 'nav[aria-label="Admin"] a';

/**
 * Where, down the sidebar, its edge button should sit: level with the nav item under the pointer, otherwise with
 * the open page's item (by the logo while the sidebar is an icon rail). `ref` is the button; its parent is the
 * sidebar's <aside>. Null until first measured.
 */
export function useSidebarEdgeTop(ref: RefObject<HTMLElement | null>): number | null {
  const [top, setTop] = useState<number | null>(null);

  useEffect(() => {
    const aside = ref.current?.parentElement;
    if (!aside) return;
    let hovered: HTMLElement | null = null;
    let frame = 0;

    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // On the icon rail an item is too narrow to share its row, so the button stays by the logo.
        const rail = document.documentElement.dataset.sidebar === "collapsed";
        const target = rail ? null : (hovered ?? aside.querySelector<HTMLElement>(`${NAV_LINK}[aria-current="page"]`));
        if (!target) return setTop(HEADER_Y);
        const box = aside.getBoundingClientRect();
        const link = target.getBoundingClientRect();
        // An item scrolled out of the nav keeps the button at the nav's top or bottom edge.
        setTop(Math.min(Math.max(link.top + link.height / 2 - box.top, HEADER_Y), box.height - 40));
      });
    };
    const over = (event: Event) => {
      const link = (event.target as Element).closest<HTMLElement>(NAV_LINK);
      if (link && link !== hovered) {
        hovered = link;
        measure();
      }
    };
    const leave = () => {
      hovered = null;
      measure();
    };

    aside.addEventListener("pointerover", over);
    aside.addEventListener("focusin", over);
    aside.addEventListener("pointerleave", leave);
    aside.addEventListener("scroll", measure, true);
    // Size changes cover the collapse animation and window resizes; mutations cover the nav streaming in and
    // aria-current moving to another item on navigation. (No usePathname: this sits in the layout's static shell.)
    const resize = new ResizeObserver(measure);
    resize.observe(aside);
    const mutations = new MutationObserver(measure);
    mutations.observe(aside, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-current"] });
    measure();

    return () => {
      cancelAnimationFrame(frame);
      aside.removeEventListener("pointerover", over);
      aside.removeEventListener("focusin", over);
      aside.removeEventListener("pointerleave", leave);
      aside.removeEventListener("scroll", measure, true);
      resize.disconnect();
      mutations.disconnect();
    };
  }, [ref]);

  return top;
}
