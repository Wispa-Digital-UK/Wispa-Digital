import { z } from "zod";
import { applicantFiltersSchema } from "@/lib/validations/hiring";
import { FILTERED_VIEWS, SCREENING_OVERRIDES } from "@/types/models/screening";

export const screeningOverrideSchema = z.enum(SCREENING_OVERRIDES).nullable();

const optionalNumber = (max: number) =>
  z
    .preprocess((value) => (value === "" ? undefined : value), z.coerce.number().int().min(0).max(max).optional())
    .catch(undefined);

/** Filtered Candidates' tab and filters from the address bar; anything malformed is dropped. */
export const filteredFiltersSchema = applicantFiltersSchema.omit({ rating: true, sort: true, year: true, archived: true }).extend({
  view: z.enum(FILTERED_VIEWS).catch("accept"),
  years: optionalNumber(40),
  /** Only CVs whose two checks disagree. */
  disagree: z.literal("yes").optional().catch(undefined),
  skill: z
    .string()
    .trim()
    .max(80)
    .optional()
    .catch(undefined)
    .transform((value) => value || undefined),
});
