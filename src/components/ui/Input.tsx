import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const controlClasses =
  "block w-full rounded-lg border border-ink-200 bg-white px-3 text-sm text-ink-950 shadow-xs " +
  "placeholder:text-ink-400 transition-colors duration-200 hover:border-ink-300 " +
  "focus:border-accent-500 focus:outline-none focus:ring-3 focus:ring-accent-500/20 " +
  "disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-500 " +
  "aria-invalid:border-danger-600 aria-invalid:focus:ring-danger-600/20";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(controlClasses, "h-10", className)} {...props} />;
}

export function Textarea({ className, rows = 4, ...props }: ComponentProps<"textarea">) {
  return <textarea rows={rows} className={cn(controlClasses, "py-2 leading-6", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <div className={cn("relative", className)}>
      <select className={cn(controlClasses, "h-10 appearance-none pr-9")} {...props} />
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-500"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path d="m5.5 7.5 4.5 4.5 4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function Checkbox({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  return (
    <input
      type="checkbox"
      className={cn("size-4 rounded border-ink-300 text-accent-600 accent-accent-600 focus-visible:outline-accent-500", className)}
      {...props}
    />
  );
}

/** A checkbox styled as a switch. Uncontrolled-friendly, so it works in plain forms. */
export function Switch({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  return (
    <input
      type="checkbox"
      role="switch"
      className={cn(
        "relative h-5 w-9 shrink-0 cursor-pointer appearance-none rounded-full bg-ink-200 transition-colors duration-200",
        "before:absolute before:top-0.5 before:left-0.5 before:size-4 before:rounded-full before:bg-white before:shadow-sm before:transition-transform before:duration-200",
        "checked:bg-accent-600 checked:before:translate-x-4",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
