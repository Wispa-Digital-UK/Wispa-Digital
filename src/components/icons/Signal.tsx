import type { ClassNameProps } from "@/types/common";

/** The Wispa signal: three arcs, as in the logo. */
export function Signal({ className }: ClassNameProps) {
  return (
    <svg className={className} viewBox="0 0 40 26" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round">
      <path d="M3 9.5a24 24 0 0 1 34 0" strokeWidth="3.4" />
      <path d="M9.5 15.5a15 15 0 0 1 21 0" strokeWidth="3.4" />
      <path d="M15.5 21.5a6.5 6.5 0 0 1 9 0" strokeWidth="3.4" />
    </svg>
  );
}
