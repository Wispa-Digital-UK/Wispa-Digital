import "server-only";
import { MEETING_REMINDER_HOURS, MESSAGE_EMAIL_GAP_MINUTES } from "@/config/emails";
import { siteUrl } from "@/config/site";
import { query, queryOne } from "@/lib/db";
import { canSendEmail, meetingEmail, messageEmail, teamRequestEmail } from "@/lib/email";
import { staffThreadHref } from "@/lib/projects";
import { truncate } from "@/lib/utils";
import { MESSAGE_THREADS_TABLE, PORTAL_USERS_TABLE, PROJECTS_TABLE, shownToClient } from "@/models/portal";
import { MEETINGS_TABLE } from "@/models/projects";
import { USERS_TABLE } from "@/models/system";
import { TEAM_REQUESTS_TABLE } from "@/models/team-requests";
import { emailWanted, projectRecipient, sendLoggedEmail, sendTeamAlert } from "@/services/emails";
import { getBillingSender } from "@/services/site-settings";
import type { AdminActor, PortalActor } from "@/types/auth";
import type { MeetingEmailRow, MeetingNotice, TeamRequestEmailRow, ThreadEmailRow } from "@/types/services";

/*
 * Emails to clients and the team inbox about project work: new messages, team member requests and meetings the
 * team adds by hand. Each runs after its change is committed, does nothing without email set up and never throws,
 * so an email problem never undoes or fails what the person did. Nothing goes out about a project hidden from the
 * client. Every email is logged in email_log, so a failed one can be sent again from Integrations.
 */

/** How much of a message an email quotes. */
const EXCERPT_LENGTH = 600;

/**
 * Claims a conversation's turn to email one side (the side being written to): at most once per gap however many
 * messages arrive. Whoever writes has just seen the conversation, so their own next email may go at once.
 */
async function claimThreadEmail(threadId: string, to: "client" | "team"): Promise<ThreadEmailRow | null> {
  const [column, writer] = to === "client" ? ["client_emailed_at", "team_emailed_at"] : ["team_emailed_at", "client_emailed_at"];
  return queryOne<ThreadEmailRow>(
    `update ${MESSAGE_THREADS_TABLE} t set ${writer} = null,
       ${column} = case when t.${column} is null or t.${column} < now() - make_interval(mins => $2) then now() else t.${column} end
     where t.id = $1 and ${shownToClient("t")}
     returning t.subject, t.client_id, t.project_id, (select name from ${PROJECTS_TABLE} where id = t.project_id) as project_name,
       t.${column} = now() as due`,
    [threadId, MESSAGE_EMAIL_GAP_MINUTES],
  ).then((row) => (row?.due ? row : null));
}

/** Runs one email job when email is set up, and keeps any failure in the server log. */
const run = async (label: string, work: () => Promise<unknown>): Promise<void> => {
  if (!canSendEmail()) return;
  try {
    await work();
  } catch (error) {
    console.error(`[email] ${label} failed`, error);
  }
};

/**
 * The team wrote to the client: their portal logins that can read messages, and haven't turned these emails off, get
 * an email, spaced out per conversation.
 */
export async function emailClientAboutMessage(actor: AdminActor, threadId: string, body: string): Promise<void> {
  await run("client message email", async () => {
    const thread = await claimThreadEmail(threadId, "client");
    if (!thread) return;
    const people = await query<{ name: string; email: string }>(
      `select u.name, u.email from ${PORTAL_USERS_TABLE} pu join ${USERS_TABLE} u on u.id = pu.user_id
       where pu.client_id = $1 and pu.status = 'active' and 'messages' = any(pu.permissions) and pu.email_on_messages`,
      [thread.client_id],
    );
    if (!people.length) return;
    const sender = await getBillingSender();
    const notice = { subject: thread.subject, projectName: thread.project_name, authorName: actor.name, excerpt: truncate(body, EXCERPT_LENGTH), threadId };
    const links = { clientId: thread.client_id, projectId: thread.project_id ?? undefined };
    await Promise.all(people.map((person) => sendLoggedEmail(actor, "message", messageEmail(person.email, person.name, notice, sender), links)));
  });
}

/** The client wrote: the team inbox gets an alert with the message, spaced out per conversation. */
export async function emailTeamAboutMessage(actor: PortalActor, threadId: string, body: string): Promise<void> {
  await run("team message alert", async () => {
    const thread = await claimThreadEmail(threadId, "team");
    if (!thread) return;
    await sendTeamAlert(
      "team_alert",
      {
        subject: `💬 ${actor.clientName}: ${thread.subject}`,
        heading: `New message from ${actor.name}`,
        preheader: truncate(body, 120),
        facts: [
          ["From", `${actor.name} (${actor.clientName})`],
          ["Conversation", thread.subject],
          ...(thread.project_name ? [["Project", thread.project_name] as [string, string]] : []),
        ],
        message: truncate(body, EXCERPT_LENGTH),
        link: new URL(staffThreadHref(threadId, thread.project_id), siteUrl).toString(),
        linkLabel: "Reply in the project inbox",
        replyTo: actor.email,
      },
      { clientId: thread.client_id, projectId: thread.project_id ?? undefined },
    );
  });
}

/** A client asked to add someone to their portal: the team inbox is told where to decide. */
export async function emailTeamAboutRequest(actor: PortalActor, person: { name: string; email: string; jobTitle: string | null }): Promise<void> {
  await run("team request alert", () =>
    sendTeamAlert(
      "team_alert",
      {
        subject: `👤 ${actor.clientName} wants to add ${person.name} to their portal`,
        heading: "New team member request",
        preheader: `Asked by ${actor.name}. Approve or turn it down.`,
        facts: [
          ["Client", actor.clientName],
          ["Asked by", actor.name],
          ["Person", person.jobTitle ? `${person.name}, ${person.jobTitle}` : person.name],
          ["Email", person.email],
        ],
        link: new URL(`/admin/clients/${actor.clientId}#team-requests`, siteUrl).toString(),
        linkLabel: "Review the request",
      },
      { clientId: actor.clientId },
    ),
  );
}

/** Tells whoever asked what the team decided about a team member request. */
export async function emailRequesterAboutDecision(actor: AdminActor, requestId: string): Promise<void> {
  await run("team request answer", async () => {
    // Only while whoever asked still has an active login at the same client.
    const row = await queryOne<TeamRequestEmailRow>(
      `select r.client_id, r.name, r.email, r.status, r.reason, u.name as asker_name, u.email as asker_email
       from ${TEAM_REQUESTS_TABLE} r
       join ${USERS_TABLE} u on u.id = r.requested_by
       join ${PORTAL_USERS_TABLE} pu on pu.user_id = u.id and pu.client_id = r.client_id and pu.status = 'active'
       where r.id = $1 and r.status <> 'pending'`,
      [requestId],
    );
    if (!row) return;
    const sender = await getBillingSender();
    const notice = { personName: row.name, personEmail: row.email, approved: row.status === "approved", reason: row.reason };
    await sendLoggedEmail(actor, "team_request", teamRequestEmail(row.asker_email, row.asker_name, notice, sender), { clientId: row.client_id });
  });
}

/** The meeting and who hears about it: the person it was booked with, or the project's main contact. */
async function meetingForEmail(meetingId: string): Promise<MeetingEmailRow | null> {
  return queryOne<MeetingEmailRow>(
    `select m.title, m.starts_at, m.ends_at, m.meeting_url, m.project_id, p.name as project_name, m.attendee_name, m.attendee_email
     from ${MEETINGS_TABLE} m join ${PROJECTS_TABLE} p on p.id = m.project_id
     where m.id = $1 and m.cal_booking_uid is null and p.client_visible`,
    [meetingId],
  );
}

/**
 * A meeting the team added by hand was booked, moved, cancelled or is coming up. Cal.com emails about its own
 * bookings, so those are left alone. Returns whether an email went.
 */
export async function emailClientAboutMeeting(actor: AdminActor | null, meetingId: string, change: MeetingNotice["change"]): Promise<boolean> {
  let sent = false;
  await run("meeting email", async () => {
    const meeting = await meetingForEmail(meetingId);
    if (!meeting) return;
    const contact = await projectRecipient(meeting.project_id);
    const to = meeting.attendee_email ?? contact?.email;
    if (!to || !contact || !(await emailWanted(contact.client_id, to, "meetings"))) return;
    const sender = await getBillingSender();
    const notice: MeetingNotice = {
      change,
      title: meeting.title,
      projectName: meeting.project_name,
      startsAt: meeting.starts_at,
      endsAt: meeting.ends_at,
      meetingUrl: meeting.meeting_url,
    };
    const kind = change === "reminder" ? "meeting_reminder" : "meeting";
    const name = meeting.attendee_email ? (meeting.attendee_name ?? to) : contact.name;
    sent = await sendLoggedEmail(actor, kind, meetingEmail(to, name, notice, sender), { projectId: meeting.project_id, clientId: contact.client_id });
  });
  return sent;
}

/**
 * The scheduled job: reminds clients of hand-added meetings starting within MEETING_REMINDER_HOURS. Each meeting
 * is claimed before its email goes, so overlapping runs never send twice; one booked inside the window already
 * had its confirmation and gets no reminder. Returns how many were sent.
 */
export async function sendMeetingReminders(): Promise<number> {
  if (!canSendEmail()) return 0;
  const due = await query<{ id: string }>(
    `update ${MEETINGS_TABLE} m set reminder_sent_at = now()
     from ${PROJECTS_TABLE} p
     where p.id = m.project_id and p.client_visible
       and m.status = 'scheduled' and m.cal_booking_uid is null and m.reminder_sent_at is null
       and m.starts_at > now() and m.starts_at <= now() + make_interval(hours => $1)
       and m.created_at < m.starts_at - make_interval(hours => $1)
     returning m.id`,
    [MEETING_REMINDER_HOURS],
  );
  let sent = 0;
  for (const meeting of due) {
    if (await emailClientAboutMeeting(null, meeting.id, "reminder")) sent += 1;
  }
  return sent;
}
