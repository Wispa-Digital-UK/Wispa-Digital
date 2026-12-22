import { CalendarCheck, ExternalLink, RefreshCw } from "lucide-react";
import Link from "next/link";
import { syncCalMeetingsAction } from "@/app/admin/(shell)/projects/actions";
import { CopyLinkField } from "@/components/admin/billing/CopyLinkField";
import { ActionButton } from "@/components/admin/row-actions";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { buttonClasses } from "@/lib/ui-classes";
import type { MeetingBookingCardProps } from "@/types/admin";

/**
 * Booking through Cal.com for this project: the link to send the client, the same page filled in for booking on
 * their behalf, and a sync for anything a webhook missed. Until Cal.com is set up, says where to set it up.
 */
export function MeetingBookingCard({ projectId, booking, canEdit }: MeetingBookingCardProps) {
  if (!booking) {
    return (
      <Card>
        <CardHeader title="Booking with Cal.com" description="Not set up yet. Meetings can still be added by hand below." />
        <CardBody>
          <p className="text-sm leading-6 text-ink-600">
            Add <code className="rounded bg-ink-50 px-1.5 py-0.5 text-[13px]">CALCOM_BASE_URL</code>,{" "}
            <code className="rounded bg-ink-50 px-1.5 py-0.5 text-[13px]">CALCOM_USERNAME</code> and{" "}
            <code className="rounded bg-ink-50 px-1.5 py-0.5 text-[13px]">CALCOM_WEBHOOK_SECRET</code>, then point Cal.com’s webhook here. The steps are on{" "}
            <Link href="/admin/integrations" className="font-medium text-accent-700 hover:underline">
              Integrations
            </Link>
            .
          </p>
        </CardBody>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader
        title="Booking with Cal.com"
        description="Bookings from these links land on this project by themselves, and the client sees them in their portal."
        actions={
          canEdit && booking.canSync ? (
            <ActionButton action={syncCalMeetingsAction.bind(null, projectId)} variant="secondary" size="sm">
              <RefreshCw aria-hidden="true" /> Sync from Cal.com
            </ActionButton>
          ) : null
        }
      />
      <CardBody className="grid gap-5">
        <CopyLinkField link={booking.clientLink} label="Client booking link" hint="Send it by email or WhatsApp. Clients can also book from the Meetings page in their portal." />
        {canEdit ? (
          booking.teamLink ? (
            <div className="flex flex-wrap items-center gap-3">
              <a href={booking.teamLink} target="_blank" rel="noreferrer" className={buttonClasses("secondary", "sm")}>
                <CalendarCheck aria-hidden="true" /> Book for the client <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
              <p className="text-xs text-ink-500">Opens Cal.com filled in with the main contact. They get Cal.com’s confirmation and reminders.</p>
            </div>
          ) : (
            <p className="text-xs text-ink-500">Set a main contact with an email on the Contacts tab to book on the client’s behalf.</p>
          )
        ) : null}
      </CardBody>
    </Card>
  );
}
