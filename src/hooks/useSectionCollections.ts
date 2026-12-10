"use client";

import { useContext } from "react";
import { SectionCollectionsContext } from "@/components/page-builder/section-collections-context";

export const useSectionCollections = () => useContext(SectionCollectionsContext);
