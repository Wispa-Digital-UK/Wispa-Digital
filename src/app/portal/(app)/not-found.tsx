import Link from "next/link";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/EmptyState";
import { buttonClasses } from "@/lib/ui-classes";

/** Anything that isn't there, or isn't this client's: the same answer either way. */
export default function PortalNotFound() {
  return (
    <Card>
      <EmptyState
        title="We couldn't find that"
        description="It may have moved, or the link may be wrong."
        action={
          <Link href="/portal" className={buttonClasses("secondary")}>
            Back to overview
          </Link>
        }
      />
    </Card>
  );
}
