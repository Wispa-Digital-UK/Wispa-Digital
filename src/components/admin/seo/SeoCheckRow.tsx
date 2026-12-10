import { ArrowUpRight, CircleAlert, CircleCheck, CircleX } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { SeoCheckRowProps, SeoSeverityStyle } from "@/types/admin";
import type { SeoSeverity } from "@/types/seo";

const severities: Record<SeoSeverity, SeoSeverityStyle> = {
  critical: { icon: CircleX, className: "text-danger-600 bg-danger-50", label: "Critical" },
  warning: { icon: CircleAlert, className: "text-sun-700 bg-sun-50", label: "Improve" },
  pass: { icon: CircleCheck, className: "text-success-700 bg-success-50", label: "Passed" },
};

/** One finding: its severity, what and where, why, and a link to fix it. */
export function SeoCheckRow({ check }: SeoCheckRowProps) {
  const severity = severities[check.severity];
  const Icon = severity.icon;
  return (
    <li className="flex items-start gap-3.5 px-5 py-3.5">
      <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl", severity.className)}>
        <Icon className="size-4" aria-hidden="true" />
        <span className="sr-only">{severity.label}:</span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink-950">
          {check.label} <span className="font-normal text-ink-400">· {check.scope}</span>
        </p>
        <p className="mt-0.5 text-[13px] text-ink-500">{check.detail}</p>
      </div>
      {check.severity !== "pass" ? (
        <Link
          href={check.href}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-medium text-accent-700 ring-1 ring-accent-200 transition-colors ring-inset hover:bg-accent-50"
        >
          Fix <ArrowUpRight className="size-3.5" aria-hidden="true" />
          <span className="sr-only">
            {check.label} for {check.scope}
          </span>
        </Link>
      ) : null}
    </li>
  );
}
