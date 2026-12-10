import type { DashboardTone } from "@/types/admin";

/**
 * The dashboard's tile colours. `color` draws marks (sparklines, chart lines) and is a theme variable, so it
 * steps lighter in dark mode; text next to the marks stays in ink. Both sets were checked for colour-blind separation.
 */
export const tones: Record<DashboardTone, { color: string; wash: string; icon: string }> = {
  teal: { color: "var(--chart-1)", wash: "from-accent-100/80", icon: "bg-accent-50 text-accent-700" },
  sun: { color: "var(--chart-2)", wash: "from-sun-100/80", icon: "bg-sun-50 text-sun-700" },
  violet: {
    color: "var(--chart-3)",
    wash: "from-violet-100/70 dark:from-violet-400/10",
    icon: "bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
  },
  rose: {
    color: "var(--chart-4)",
    wash: "from-rose-100/70 dark:from-rose-400/10",
    icon: "bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300",
  },
};
