import { cn } from "@/lib/utils";
import type { ButtonSize, ButtonVariant } from "@/types/ui";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap select-none transition-[background-color,border-color,color,box-shadow] duration-150 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 " +
  "disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-accent-400 text-on-accent shadow-button hover:bg-accent-300 active:bg-accent-500",
  secondary: "border border-line bg-card text-ink-900 shadow-xs hover:border-ink-300 hover:bg-ink-50 active:bg-ink-100 [&_svg]:text-ink-500",
  ghost: "text-ink-600 hover:bg-ink-100 hover:text-ink-950 active:bg-ink-200/70",
  danger: "bg-danger-600 text-white shadow-button hover:bg-danger-700 dark:text-night",
  dark: "bg-ink-950 text-card shadow-button hover:bg-ink-800",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-[15px]",
};

/** Admin button styling, for links and plain anchors that should look like a Button. */
export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string): string {
  return cn(buttonBase, buttonVariants[variant], buttonSizes[size], className);
}

/** Shared look of the admin text inputs, textareas and selects. */
export const controlClasses =
  "block w-full rounded-lg border border-ink-200 bg-card px-3 text-sm text-ink-950 shadow-xs " +
  "placeholder:text-ink-400 transition-colors duration-200 hover:border-ink-300 " +
  "focus:border-accent-500 focus:outline-none focus:ring-3 focus:ring-accent-500/15 " +
  "disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-500 " +
  "aria-invalid:border-danger-600 aria-invalid:focus:ring-danger-600/20";

/** Small uppercase label above grouped nav items and stat captions. */
export const eyebrowClasses = "text-[11px] font-semibold tracking-[0.08em] text-ink-500 uppercase";

/** Columns of the dashboard's row lists: who, what, when, and the open arrow. */
export const dashboardRowColumns =
  "grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1.1fr)_minmax(0,0.9fr)_auto]";
