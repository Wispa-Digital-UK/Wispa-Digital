import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/EmptyState";
import type { PortalPlaceholderProps } from "@/types/portal";

/** A portal tab that isn't built yet: its heading and what it will hold. */
export function PortalPlaceholder({ section }: PortalPlaceholderProps) {
  return (
    <>
      <h1 className="font-display text-[26px] font-semibold tracking-tight text-ink-950">{section.title}</h1>
      <Card className="mt-6">
        <EmptyState title="Coming soon" description={section.description} />
      </Card>
    </>
  );
}
