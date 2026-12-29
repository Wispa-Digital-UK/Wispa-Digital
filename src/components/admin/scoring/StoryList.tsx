import { Check, CircleHelp, TriangleAlert } from "lucide-react";
import type { StoryListProps } from "@/types/scoring";

const looks = {
  good: { icon: Check, className: "text-success-600" },
  gap: { icon: CircleHelp, className: "text-ink-500" },
  concern: { icon: TriangleAlert, className: "text-warning-600" },
};

/** Strengths, gaps or concerns, a line each. */
export function StoryList({ title, items, tone, empty }: StoryListProps) {
  const { icon: Icon, className } = looks[tone];
  return (
    <div>
      <h4 className="mb-1.5 text-[13px] font-semibold text-ink-900">{title}</h4>
      {items.length ? (
        <ul className="grid gap-1.5">
          {items.map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm leading-5 text-ink-700">
              <Icon className={`mt-0.5 size-4 shrink-0 ${className}`} aria-hidden="true" />
              <span className="min-w-0">{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-500">{empty}</p>
      )}
    </div>
  );
}
