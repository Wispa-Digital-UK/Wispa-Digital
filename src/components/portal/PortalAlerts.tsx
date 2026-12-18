import { AlertTriangle, ArrowRight, Clock, Sparkles } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { PortalAlert } from "@/types/models/portal";
import type { PortalAlertsProps } from "@/types/portal";

const looks: Record<PortalAlert["tone"], { box: string; icon: typeof Clock }> = {
  danger: { box: "border-danger-600/25 bg-danger-50 text-danger-700", icon: AlertTriangle },
  warning: { box: "border-warning-600/25 bg-warning-50 text-warning-700", icon: Clock },
  accent: { box: "border-accent-600/25 bg-accent-50 text-accent-700", icon: Sparkles },
};

/** What needs the client now: overdue invoices, work to approve, proposals to answer, a deadline this week. */
export function PortalAlerts({ alerts }: PortalAlertsProps) {
  if (alerts.length === 0) return null;
  return (
    <ul className="grid gap-3 md:grid-cols-2" aria-label="Needs your attention">
      {alerts.map((alert) => {
        const { box, icon: Icon } = looks[alert.tone];
        return (
          <li key={alert.message}>
            <Link href={alert.href} className={cn("group flex items-center gap-3 rounded-2xl border px-4 py-3 text-[13.5px] font-medium", box)}>
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{alert.message}</span>
              <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
