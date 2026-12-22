import { ArrowRight, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { tones } from "@/components/admin/dashboard/tones";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { DashboardTone, PriorityUrgency, TodayPrioritiesProps } from "@/types/admin";

const urgency: Record<PriorityUrgency, { tone: DashboardTone; label: string; dot: string }> = {
  late: { tone: "rose", label: "Late", dot: "bg-rose-500" },
  waiting: { tone: "sun", label: "Waiting on us", dot: "bg-sun-500" },
  new: { tone: "teal", label: "New", dot: "bg-teal-400" },
};

/** The dashboard's action centre: everything waiting on someone, most urgent first, each one click from being dealt with. */
export function TodayPriorities({ items }: TodayPrioritiesProps) {
  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Today's priorities"
        description={items.length ? "What needs someone now, late things first." : "Nothing is waiting on the team."}
        actions={
          items.length ? (
            <span className="rounded-full bg-ink-50 px-3 py-1 text-xs font-medium text-ink-600 tabular-nums ring-1 ring-line ring-inset">{items.length} to do</span>
          ) : null
        }
      />
      {items.length === 0 ? (
        <p className="flex items-center gap-3 px-5 py-6 text-sm text-ink-600">
          <CheckCircle2 className="size-5 shrink-0 text-teal-500" aria-hidden="true" />
          All clear. Nothing is late, unanswered or waiting for a first look.
        </p>
      ) : (
        <ul className="grid divide-y divide-line md:grid-cols-2 md:divide-y-0">
          {items.map((item) => {
            const Icon = item.icon;
            const level = urgency[item.urgency];
            return (
              <li key={item.label} className="md:border-b md:border-line md:odd:border-r">
                <Link
                  href={item.href}
                  className="group flex items-center gap-3.5 px-5 py-4 transition-colors duration-150 hover:bg-ink-50/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-400"
                >
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tones[level.tone].icon)} aria-hidden="true">
                    <Icon className="size-[18px]" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink-950">{item.label}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-500">
                      <span className={cn("size-1.5 shrink-0 rounded-full", level.dot)} aria-hidden="true" />
                      <span className="sr-only">{level.label}: </span>
                      <span className="truncate">{item.detail}</span>
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink-50 px-3 py-1.5 text-xs font-semibold text-ink-700 ring-1 ring-line transition-colors duration-150 ring-inset group-hover:bg-accent-400 group-hover:text-on-accent group-hover:ring-transparent">
                    {item.action} <ArrowRight className="size-3.5" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
