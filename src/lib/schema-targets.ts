import { pageKeys, pageTemplate } from "@/lib/page-builder";
import type { SelectOption } from "@/types/common";

/** Where a structured-data entry can be printed: every page, or one page. */
export const schemaTargetOptions = (): SelectOption[] => [
  { value: "site", label: "Every page" },
  ...pageKeys.map((key) => ({ value: `page:${key}`, label: `${pageTemplate(key).title} page` })),
];

export const schemaTargetLabel = (target: string) => schemaTargetOptions().find((option) => option.value === target)?.label ?? target;
