import { Bell } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { requireClientSession } from "@/lib/portal-auth";
import { PortalProfileMenu } from "./PortalProfileMenu";

/** Who is signed in and for which company, the bell (notifications come in a later phase) and the account menu. */
export async function PortalTopBar() {
  const actor = await requireClientSession();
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
        <span
          className="grid size-11 place-items-center rounded-full border border-line bg-card text-ink-400 shadow-soft"
          title="Notifications are coming soon"
        >
          <Bell className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
          <span className="sr-only">Notifications are coming soon</span>
        </span>
        <PortalProfileMenu name={actor.name} email={actor.email} clientName={actor.clientName} />
      </div>
    </div>
  );
}
