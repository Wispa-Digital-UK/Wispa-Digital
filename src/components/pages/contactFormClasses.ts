import { cn } from "@/lib/utils";

export const caption = "text-xs leading-none font-semibold tracking-[0.14em] text-muted uppercase";

/** A text field. Once the visitor has touched it, an invalid value gets a red edge (`:user-invalid`). */
export const control =
  "w-full rounded-[14px] bg-canvas px-4.5 py-3.75 text-[16.5px] leading-[1.5] font-normal text-fg shadow-[inset_0_0_0_1px_var(--line-2)] transition-shadow duration-300 focus:shadow-[inset_0_0_0_2px_var(--accent)] focus:outline-none user-invalid:shadow-[inset_0_0_0_2px_#f87171]";

/** The same field, tighter, for a form in a side column. Stays 16px on small screens so iOS doesn't zoom in on focus. */
export const compactControl = cn(control, "px-4 py-2.75 text-[15px] max-lg:text-base");

/** A choice pill, filled when chosen. */
export function pill(on: boolean) {
  return cn(
    "h-10.5 cursor-pointer rounded-full px-4.5 text-[14.5px] leading-none font-medium [transition:background-color_0.35s_var(--ease-out-expo),color_0.35s,box-shadow_0.35s]",
    on
      ? "bg-accent text-accent-ink"
      : "text-fg-2 shadow-[inset_0_0_0_1px_var(--line-2)] hover:text-fg hover:shadow-[inset_0_0_0_1px_var(--fg)]",
  );
}
