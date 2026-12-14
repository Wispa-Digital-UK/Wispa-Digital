"use client";

import { useRef } from "react";
import { useMotion } from "@/hooks/useMotion";

/** Reveals a section as it scrolls in: its h2 splits into lines (unless `split` is off), [data-reveal] children fade up. Returns the section ref. */
export function useSectionReveal(split = true) {
  const root = useRef<HTMLElement>(null);
  useMotion(
    ({ splitReveal, batchReveal }) => {
      if (split) splitReveal(root.current!.querySelector("h2"));
      batchReveal(root.current!);
    },
    { scope: root },
  );
  return root;
}
