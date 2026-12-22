import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import type { IntegrationCardProps } from "@/types/admin";

/** One connected service: whether it's set up, the settings that matter (never a key), and how to finish setting it up. */
export function IntegrationCard({ title, description, connected, rows, children }: IntegrationCardProps) {
  return (
    <Card>
      <CardHeader
        title={title}
        description={description}
        actions={
          <Badge tone={connected ? "success" : "warning"} dot>
            {connected ? "Connected" : "Not set up"}
          </Badge>
        }
      />
      <CardBody className="grid gap-4">
        <dl className="grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-[auto_1fr]">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-ink-500">{label}</dt>
              <dd className="min-w-0 font-medium break-words text-ink-900">{value}</dd>
            </div>
          ))}
        </dl>
        {children}
      </CardBody>
    </Card>
  );
}
