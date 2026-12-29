import { cn } from "@/lib/utils";
import type { ColumnAlign, ColumnBreakpoint, DataTableColumnBase, TableActionTone } from "@/types/admin";
import type { BadgeTone, ButtonSize, ButtonVariant } from "@/types/ui";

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

/** An icon in a tinted tile, by tone: section headings and card headers in the portal. */
export const iconTileTones: Record<BadgeTone, string> = {
  neutral: "bg-ink-100 text-ink-600 ring-line",
  accent: "bg-accent-400/10 text-accent-600 ring-accent-400/25",
  success: "bg-success-500/10 text-success-600 ring-success-500/25",
  warning: "bg-warning-500/10 text-warning-600 ring-warning-500/25",
  danger: "bg-danger-500/10 text-danger-600 ring-danger-500/25",
};

/** Admin button styling, for links and plain anchors that should look like a Button. */
export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string): string {
  return cn(buttonBase, buttonVariants[variant], buttonSizes[size], className);
}

/*
 * Sign-in forms (admin and client portal), in the public site's tokens: light band ink #060b10 / #687681,
 * accent #087c82 / #14b3bb, hero accent #5ce3df on #02171a.
 */
export const authLabelTone = "[&>label]:text-[#34424c]";
export const authFieldIcon =
  "pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-[#8a97a1] transition-colors peer-focus:text-[#087c82]";
export const authFieldInput =
  "peer h-[52px] rounded-2xl border-[rgb(6_24_32/0.12)] bg-[#f7f9f9] pl-12 text-[15px] text-[#060b10] shadow-none placeholder:text-[#8a97a1] " +
  "hover:border-[rgb(6_24_32/0.22)] focus:border-[#14b3bb] focus:bg-white focus:ring-[#14b3bb]/20";
/** The website's primary button: teal pill, dark arrow disc; a dark fill rises on hover. */
export const authSubmitClasses =
  "group relative isolate mt-3 flex h-14 w-full items-center justify-between overflow-hidden rounded-full bg-[#5ce3df] pr-2 pl-7 font-brand text-[15px] font-bold text-[#02171a] " +
  "transition-colors duration-500 before:absolute before:inset-0 before:-z-10 before:translate-y-[101%] before:rounded-[inherit] before:bg-[#060b10] before:transition-transform " +
  "before:duration-500 before:ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-white hover:before:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-3 " +
  "focus-visible:outline-[#14b3bb] disabled:pointer-events-none disabled:opacity-70";
export const authSubmitDiscClasses =
  "grid size-10 place-items-center rounded-full bg-[#02171a] text-[#5ce3df] transition-colors duration-500 group-hover:bg-[#f3f6f6] group-hover:text-[#060b10]";

/** Shared look of the admin text inputs, textareas and selects. */
export const controlClasses =
  "block w-full rounded-lg border border-ink-200 bg-card px-3 text-sm text-ink-950 shadow-xs " +
  "placeholder:text-ink-400 transition-colors duration-200 hover:border-ink-300 " +
  "focus:border-accent-500 focus:outline-none focus:ring-3 focus:ring-accent-500/15 " +
  "disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-500 " +
  "aria-invalid:border-danger-600 aria-invalid:focus:ring-danger-600/20";

/** Small uppercase label above grouped nav items and stat captions. */
export const eyebrowClasses = "text-[11px] font-semibold tracking-[0.08em] text-ink-500 uppercase";

const columnAlign: Record<ColumnAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

const columnHidden: Record<ColumnBreakpoint, string> = {
  sm: "max-sm:hidden",
  md: "max-md:hidden",
  lg: "max-lg:hidden",
  xl: "max-xl:hidden",
};

/** Alignment, responsive visibility and custom classes of a data-table column, for its header and cells alike. */
export function columnClasses({ align, hideBelow, className }: Pick<DataTableColumnBase, "align" | "hideBelow" | "className">): string {
  return cn(align && columnAlign[align], hideBelow && columnHidden[hideBelow], className);
}

const tableActionTones: Record<TableActionTone, string> = {
  neutral: "hover:border-accent-600/25 hover:bg-accent-50 hover:text-accent-700 active:bg-accent-100",
  danger: "hover:border-danger-600/30 hover:bg-danger-50 hover:text-danger-600 active:bg-danger-100",
};

/** Icon button in a table's Actions column (view, edit, delete…): quiet until its row is hovered; `group/action` drives its tooltip. */
export function tableActionClasses(tone: TableActionTone = "neutral"): string {
  return cn(
    "group/action relative inline-grid size-9 shrink-0 place-items-center rounded-xl border border-transparent text-ink-500",
    "transition-[background-color,border-color,color,translate] duration-150 group-hover/row:border-line group-hover/row:bg-card hover:-translate-y-px active:translate-y-0",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500",
    "disabled:pointer-events-none disabled:opacity-40 [&>svg]:size-4 [&>svg]:shrink-0",
    tableActionTones[tone],
  );
}

/** A slot in a pager: page numbers and the previous/next arrows. The current page is outlined in the accent. */
export function pageItemClasses(active = false): string {
  return cn(
    "inline-grid h-8 min-w-8 place-items-center rounded-lg border px-2 text-[13px] font-medium tabular-nums transition-colors duration-150",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 [&>svg]:size-4",
    "aria-disabled:pointer-events-none aria-disabled:opacity-40 disabled:pointer-events-none disabled:opacity-40",
    active ? "border-accent-500 bg-accent-500 font-semibold text-on-accent shadow-glow" : "border-transparent text-ink-700 hover:bg-ink-100 hover:text-ink-950",
  );
}

/**
 * From tablet width the Actions column sticks to the right edge so its buttons stay in view while the table
 * scrolls sideways; a soft shadow shows only while columns are hidden under it (`data-overflow` on the table).
 * On phones it scrolls with the rest, so it never covers the record's name.
 */
export const stickyActionsClasses =
  "md:sticky md:right-0 md:group-data-[overflow=true]/table:shadow-[-10px_0_12px_-12px_rgb(6_11_16/0.28)]";

/** "Showing 1–20 of 45" beside a pager. */
export const pageSummaryClasses = "text-[13px] text-ink-500 tabular-nums";

/** Columns of the dashboard's row lists: who, what, when, and the open arrow. */
export const dashboardRowColumns =
  "grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1.1fr)_minmax(0,0.9fr)_auto]";

/** An item in a dropdown menu. */
export const menuItemClass =
  "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] font-medium text-ink-700 transition-colors duration-150 hover:bg-paper hover:text-ink-950 focus-visible:bg-paper focus-visible:outline-none [&_svg]:size-4 [&_svg]:text-ink-500";

/** A tab across the top of a section, and the button that opens its other pages. */
export const sectionTabClass = (active: boolean) =>
  cn(
    "inline-flex h-9 shrink-0 items-center gap-2 rounded-xl px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-400",
    active ? "bg-linear-to-r from-teal-400 to-cyan-400 font-semibold text-on-accent shadow-[0_0_16px_rgb(45_212_191/0.3)]" : "text-ink-500 hover:bg-ink-50 hover:text-ink-900",
  );



/** The magnifier inside a search box; its input takes `pl-9` to clear it. */
export const searchIconClasses = "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400";

/** A dashboard panel: a padded card with a hairline ring. */
export const panelClasses = "rounded-panel bg-card p-6 shadow-soft ring-1 ring-line ring-inset";

/** A card whose header and rows run edge to edge, so its corners clip them. */
export const flushCardClasses = "overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line";

/** The current tab in a segmented control. */
export const segmentActiveClasses = "bg-card text-ink-950 shadow-[0_1px_2px_rgb(10_15_29/0.08),0_0_0_1px_rgb(10_15_29/0.04)]";

/** A choice in a row of pills: the picked one glows teal, the rest stay outlined. */
export const pillActiveClasses = "bg-teal-400 text-on-accent ring-transparent shadow-[0_0_16px_rgb(45_212_191/0.35)]";
export const pillIdleClasses = "text-ink-600 ring-ink-950/10 hover:bg-ink-950/[0.05] hover:text-ink-950";

/** Small accent link with an arrow, beside a card's heading. */
export const cardLinkClasses = "inline-flex items-center gap-1 text-[13px] font-medium text-accent-700 hover:underline";

/** Accent tile behind the icon that leads a list item. */
export const iconTileClasses = "grid size-10 shrink-0 place-items-center rounded-xl bg-accent-500/10 text-accent-600";

/** The error message at the top of a sign-in form. */
export const formAlertClasses = "flex gap-2.5 rounded-2xl border border-danger-600/20 bg-danger-50 px-4 py-3 text-sm text-danger-700";

/* Drag-and-drop boards: applicants, leads and tasks. */

/** A column while a card is held over it. */
export const boardColumnOverClasses = "border-teal-400/60 bg-teal-400/[0.05] shadow-[0_0_0_4px_rgb(45_212_191/0.12)]";

/** The number of cards, in a column's header. */
export const boardCountClasses =
  "grid h-6 min-w-6 place-items-center rounded-lg bg-ink-950/[0.06] px-1.5 text-xs font-semibold text-ink-800 tabular-nums ring-1 ring-ink-950/[0.06] ring-inset";

/** A column's scrolling list of cards. */
export const boardListClasses = "flex flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain px-2.5 pb-2.5";

/** A small tag on a card; the card adds its colour. */
export const boardTagClasses = "inline-flex h-6 items-center gap-1 rounded-md px-1.25 font-medium ring-1 ring-inset [&_svg]:size-3";
