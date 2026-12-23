import type { Metadata } from "next";
import { MeetingBooker } from "@/components/portal/MeetingBooker";
import { PortalMeetingList } from "@/components/portal/PortalMeetingList";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/EmptyState";
import { requirePortalPermission } from "@/lib/portal-auth";
import { portalCan } from "@/lib/portal-permissions";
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
  const canMessage = portalCan(actor, "messages");

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Meetings"
        description="Let's talk. Book a call with the team, join it from here, and find the notes from every meeting."
      />
      {booking ? (
        <Card>
          <CardHeader title="Book a meeting" description="Pick a time that suits you. It goes straight into our calendar, and you’ll get a confirmation by email." />
          <MeetingBooker booking={booking} />
        </Card>
      ) : null}
      <Card>
        <CardHeader
          title={upcoming.length ? `Coming up (${upcoming.length})` : "Coming up"}
          description="We email you whenever a meeting is booked, moved or cancelled, and a reminder in the 24 hours before the meetings we set up."
        />
        <PortalMeetingList
          meetings={upcoming}
          canMessage={canMessage}
          empty={<EmptyState title="Nothing booked yet" description={booking ? "Pick a time above and it shows up here, ready to join." : "Meetings the team sets up with you show up here."} />}
        />
      </Card>
      {past.length ? (
        <Card>
          <CardHeader title="Past meetings" description="What we talked about, with the team's notes for you." />
          <PortalMeetingList meetings={past} empty={null} initial={3} />
        </Card>
      ) : null}
    </div>
  );
}
