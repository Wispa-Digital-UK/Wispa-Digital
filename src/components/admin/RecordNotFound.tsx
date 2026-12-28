import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import type { RecordNotFoundProps } from "@/types/admin";

/** For an address that leads to nothing: it was deleted, or the link is wrong. */
export function RecordNotFound({ title, backHref, backLabel }: RecordNotFoundProps) {
  return (
    <Card>
      <EmptyState title={title} description="It may have been deleted, or the link may be wrong." action={<LinkButton href={backHref}>{backLabel}</LinkButton>} />
    </Card>
  );
}
