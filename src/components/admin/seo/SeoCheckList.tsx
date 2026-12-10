import { CircleCheck } from "lucide-react";
import { SeoCheckRow } from "@/components/admin/seo/SeoCheckRow";
import type { SeoCheckListProps } from "@/types/admin";

/** The SEO check's findings: what to fix first, then what already passes (folded away). */
export function SeoCheckList({ checks }: SeoCheckListProps) {
  const open = checks.filter((check) => check.severity !== "pass");
  const passed = checks.filter((check) => check.severity === "pass");
  return (
    <div>
      {open.length ? (
        <ul className="divide-y divide-line">
          {open.map((check) => (
            <SeoCheckRow key={check.id} check={check} />
          ))}
        </ul>
      ) : (
        <p className="px-5 py-6 text-sm text-ink-600">Nothing to fix. Every check passes.</p>
      )}
      {passed.length ? (
        <details className="group border-t border-line">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 text-[13px] font-medium text-ink-600 hover:text-ink-950 [&::-webkit-details-marker]:hidden">
            <CircleCheck className="size-4 text-success-600" aria-hidden="true" />
            {passed.length} checks passed
            <span className="ml-auto text-xs text-ink-400 group-open:hidden">Show</span>
            <span className="ml-auto hidden text-xs text-ink-400 group-open:inline">Hide</span>
          </summary>
          <ul className="divide-y divide-line border-t border-line bg-paper/40">
            {passed.map((check) => (
              <SeoCheckRow key={check.id} check={check} />
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
