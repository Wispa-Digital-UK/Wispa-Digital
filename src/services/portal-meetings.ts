import "server-only";
import { bookingEmbed, bookingLink, calConfig } from "@/lib/calcom";
import { query } from "@/lib/db";
import { assertPortalCan } from "@/lib/portal-permissions";
import { PROJECTS_TABLE, toClientMeeting } from "@/models/portal";
import { MEETINGS_TABLE } from "@/models/projects";
import type { PortalActor } from "@/types/auth";
import type { PortalBooking } from "@/types/calcom";
import type { ClientMeeting, PortalMeetingRow } from "@/types/models/portal";

/*
 * The portal's Meetings page. Everything is scoped to the signed-in client: their own client id on both the meeting
 * and its project, and only projects they can see. The team's notes never leave the admin.
 */

/** The client's meetings: coming ones soonest first, then the rest latest first. */
export async function listPortalMeetings(actor: PortalActor): Promise<ClientMeeting[]> {
  assertPortalCan(actor, "meetings");
  const rows = await query<PortalMeetingRow>(
    `select m.id, m.project_id, p.name as project_name, m.title, m.starts_at, m.ends_at, m.meeting_url, m.status, m.client_booked,
       (m.status = 'scheduled' and m.ends_at > now()) as upcoming
     from ${MEETINGS_TABLE} m join ${PROJECTS_TABLE} p on p.id = m.project_id
     where m.client_id = $1 and p.client_id = $1 and p.client_visible
     order by (m.status = 'scheduled' and m.ends_at > now()) desc,
       case when m.status = 'scheduled' and m.ends_at > now() then m.starts_at end asc,
       m.starts_at desc
     limit 100`,
    [actor.clientId],
  );
  return rows.map(toClientMeeting);
}

/**
 * The booking panel: the client's projects still running, and the Cal.com booking page for the one picked (the
 * first when none is), filled in with their name and email. Null until Cal.com is set up.
 */
export async function getPortalBooking(actor: PortalActor, projectId: string | null): Promise<PortalBooking | null> {
  assertPortalCan(actor, "meetings");
  const config = calConfig();
  if (!config) return null;
  const projects = await query<{ id: string; name: string }>(
    `select id, name from ${PROJECTS_TABLE}
     where client_id = $1 and client_visible and status in ('planning', 'active', 'on_hold')
     order by status = 'active' desc, name`,
    [actor.clientId],
  );
  const picked = projects.find((project) => project.id === projectId) ?? projects[0];
  const prefill = { name: actor.name, email: actor.email };
  return {
    projects,
    selected: picked ? { ...picked, link: bookingLink(config, picked.id, prefill), embed: bookingEmbed(config, picked.id, prefill) } : null,
  };
}
