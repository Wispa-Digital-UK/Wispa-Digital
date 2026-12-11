import { cn } from "@/lib/utils";
import type { TagPillsProps } from "@/types/site";

/** Tags as small outlined pills. */
export function TagPills({ tags, className }: TagPillsProps) {
  if (!tags.length) return null;
  return (
    <ul className={cn("flex flex-wrap gap-2", className)} aria-label="Tags">
      {tags.map((tag) => (
        <li key={tag} className="rounded-full border border-line-2 px-3 py-1.5 text-[11.5px] leading-none font-semibold tracking-[0.08em] text-fg-2 uppercase">
          {tag}
        </li>
      ))}
    </ul>
  );
}
