"use client";

import { SectionCollectionsContext } from "@/components/page-builder/section-collections-context";
import type { SectionCollectionsProviderProps } from "@/types/page-builder";

/** Hands server-loaded collections to the client sections below it. */
export function SectionCollectionsProvider({ value, children }: SectionCollectionsProviderProps) {
  return <SectionCollectionsContext value={value}>{children}</SectionCollectionsContext>;
}
