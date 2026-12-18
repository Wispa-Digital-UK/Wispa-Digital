import { z } from "zod";
import { ANALYTICS_RANGES, ANALYTICS_TABS } from "@/types/analytics";

const isoDate = z.iso.date().optional().catch(undefined);

/** The report's address: `?tab=revenue&range=custom&from=2026-11-01&to=2026-11-30`. Anything odd falls back to the defaults. */
export const analyticsParamsSchema = z.object({
  tab: z.enum(ANALYTICS_TABS).catch("overview"),
  range: z.enum(ANALYTICS_RANGES).catch("30d"),
  from: isoDate,
  to: isoDate,
});
