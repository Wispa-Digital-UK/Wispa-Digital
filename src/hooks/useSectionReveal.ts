"use client";

import { useRef } from "react";
import { useMotion } from "@/hooks/useMotion";

/** Reveals a section as it scrolls in: its h2 splits into lines, [data-reveal] children fade up. Returns the section ref. */
export function useSectionReveal() {
  const root = useRef<HTMLElement>(null);
  useMotion(
    ({ splitReveal, batchReveal }) => {
      splitReveal(root.current!.querySelector("h2"));
      batchReveal(root.current!);
    },
    { scope: root },
  );
  return root;
}
