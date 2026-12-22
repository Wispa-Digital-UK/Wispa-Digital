import type { Metadata } from "next";
import { MeetingBooker } from "@/components/portal/MeetingBooker";
import { PortalMeetingList } from "@/components/portal/PortalMeetingList";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/EmptyState";
import { requirePortalPermission } from "@/lib/portal-auth";
import { singleParams } from "@/lib/url";
import { idSchema } from "@/lib/validations/common";
import { getPortalBooking, listPortalMeetings } from "@/services/portal-meetings";

export const metadata: Metadata = { title: "Meetings" };

export default async function PortalMeetingsPage({ searchParams }: PageProps<"/portal/meetings">) {
  const [actor, query] = await Promise.all([requirePortalPermission("meetings"), searchParams]);
  const picked = idSchema.safeParse(singleParams(query).project);
  const [meetings, booking] = await Promise.all([listPortalMeetings(actor), getPortalBooking(actor, picked.success ? picked.data : null)]);
  const upcoming = meetings.filter((meeting) => meeting.upcoming);
  const past = meetings.filter((meeting) => !meeting.upcoming);

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Meetings"
        description={upcoming.length ? `${upcoming.length} coming up. You’ll get a reminder by email before each one.` : "Book a call with the team, and see every meeting on your projects."}
      />
      {booking ? (
        <Card>
          <CardHeader title="Book a meeting" description="Pick a time that suits you. It goes straight into our calendar, and you’ll get a confirmation by email." />
          <MeetingBooker booking={booking} />
        </Card>
      ) : null}
      <Card>
        <CardHeader title="Coming up" />
        <PortalMeetingList meetings={upcoming} empty={<EmptyState title="Nothing booked" description={booking ? "Book a time above and it shows here." : "Meetings the team sets up show here."} />} />
      </Card>
      {past.length ? (
        <Card>
          <CardHeader title="Past and cancelled" />
          <PortalMeetingList meetings={past} empty={null} />
        </Card>
      ) : null}
    </div>
  );
}
