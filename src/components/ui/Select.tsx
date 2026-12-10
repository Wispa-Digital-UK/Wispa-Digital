import { controlClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { SelectProps } from "@/types/ui";

export function Select({ className, ...props }: SelectProps) {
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
