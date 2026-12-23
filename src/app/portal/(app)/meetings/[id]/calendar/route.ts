import { siteUrl } from "@/config/site";
import { meetingIcs } from "@/lib/calendar";
import { getPortalSession } from "@/lib/portal-auth";
import { portalCan } from "@/lib/portal-permissions";
import { idSchema } from "@/lib/validations/common";
import { getPortalMeetingForCalendar } from "@/services/portal-meetings";

/** One of the client's meetings still to come, as an .ics file for Apple Calendar, Outlook and the rest; 404 for anyone else's. */
export async function GET(_request: Request, { params }: RouteContext<"/portal/meetings/[id]/calendar">) {
  const actor = await getPortalSession();
  if (!actor) return new Response("Sign in to add this meeting to your calendar.", { status: 401 });
  const { id } = await params;
  if (!idSchema.safeParse(id).success || !portalCan(actor, "meetings")) return new Response("Not found", { status: 404 });
  const meeting = await getPortalMeetingForCalendar(actor, id).catch((error: unknown) => {
    console.error("[portal] calendar file failed", error);
    return null;
  });
  if (!meeting) return new Response("Not found", { status: 404 });
  return new Response(meetingIcs(meeting, new URL(siteUrl).host), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="wispa-meeting.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
