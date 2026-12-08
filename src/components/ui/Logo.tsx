import { cn } from "@/lib/utils";

/** Text wordmark used until a logo is uploaded in Site Settings. */
export function Logo({ name = "Wispa Digital", tone = "dark", className }: { name?: string; tone?: "dark" | "light"; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display text-[15px] font-semibold tracking-tight", tone === "light" ? "text-white" : "text-ink-950", className)}>
      <span aria-hidden="true" className="grid size-7 place-items-center rounded-lg bg-accent-500 text-[13px] font-bold text-white">
        {name.charAt(0)}
      </span>
      {name}
    </span>
  );
}
