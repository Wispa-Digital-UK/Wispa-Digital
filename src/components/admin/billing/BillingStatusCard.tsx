import { Badge } from "@/components/ui/Badge";
import { Card, CardBody } from "@/components/ui/card";
import type { BillingStatusCardProps } from "@/types/billing";

/** Where a proposal or invoice is: its status, what that means, and the dates that got it there. */
export function BillingStatusCard({ label, tone, hint, children }: BillingStatusCardProps) {
  return (
    <Card>
      <CardBody className="space-y-3">
        <Badge tone={tone} dot className="h-7 px-3 text-[13px]">
          {label}
        </Badge>
        <p className="text-sm leading-6 text-ink-600">{hint}</p>
        {children}
      </CardBody>
    </Card>
  );
}
