import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { requireClientSession } from "@/lib/portal-auth";
import { countUnreadNotifications } from "@/services/notifications";
import { PortalBell } from "./PortalBell";
import { PortalProfileMenu } from "./PortalProfileMenu";

/** Who is signed in and for which company, the bell with the unread count and the account menu. */
export async function PortalTopBar() {
  const actor = await requireClientSession();
  const unread = await countUnreadNotifications(actor);
  return (
    <div className="flex h-11 items-center gap-3">
      <Link href="/portal" className="rounded-lg lg:hidden" aria-label="Client portal, overview">
        <Logo labelClassName="max-sm:sr-only" />
      </Link>
      <div className="min-w-0 max-lg:hidden">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-ink-500 uppercase">Client portal</p>
        <p className="truncate font-display text-[17px] font-semibold text-ink-950">{actor.clientName}</p>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <PortalBell unread={unread} />
        <PortalProfileMenu name={actor.name} email={actor.email} clientName={actor.clientName} photo={actor.photo} />
      </div>
    </div>
  );
}
