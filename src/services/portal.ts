import "server-only";
import { RECENT_PROGRESS_DAYS, UPCOMING_MEETINGS_SHOWN } from "@/config/projects";
import { siteUrl } from "@/config/site";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertPortalCan, portalCan } from "@/lib/portal-permissions";
import { privateBucket, signedDownloadUrl } from "@/lib/storage";
import { formatDate } from "@/lib/dates";
import { CLIENTS_TABLE } from "@/models/crm";
import {
  DELIVERABLES_TABLE,
  MESSAGE_THREADS_TABLE,
  MILESTONES_TABLE,
  PORTAL_USERS_TABLE,
  PROJECT_MEMBERS_TABLE,
  PROJECTS_TABLE,
  shownToClient,
  toClientActivityActor,
  toClientDeliverable,
  toClientMeeting,
  toClientMilestone,
  toClientProject,
  toClientTeamMember,
  toPortalEvent,
  UNREAD_MESSAGES_SQL,
} from "@/models/portal";
import { MEETINGS_TABLE } from "@/models/projects";
import { ADMINS_TABLE, USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { sendTeamAlert } from "@/services/emails";
import { notify } from "@/services/notifications";
import type { PortalAccess, PortalActor } from "@/types/auth";
import type { PortalPermission } from "@/types/models/projects";
import type {
  ClientDeliverable,
  ClientProject,
  ClientProjectDetail,
  DeliverableDecision,
  DeliverableStatus,
  PortalAlert,
  PortalDeadlineRow,
  PortalDeliverableRow,
  PortalEventRow,
  PortalMeetingRow,
  PortalMilestoneRow,
  PortalOverview,
  PortalProjectRow,
  PortalStatsRow,
  PortalTeamRow,
  PortalUserStatus,
} from "@/types/models/portal";

/*
 * Everything a client sees on /portal. Tenant isolation: every query is scoped to `actor.clientId`, which
 * comes from the session's portal_users row (see requireClientSession). No function here takes a client id
 * from its caller, and a record that belongs to someone else reads as not found. Queries select only
 * client-safe columns; budgets, internal notes and team details are never read.
 */

const UPCOMING_DAYS = 7;

/** Projects the client may see. `$1` is the client id. */
const visibleProjects = `p.client_id = $1 and p.client_visible`;

/** Deliverables the client may see, with their project's name. `$1` is the client id. */
const selectDeliverables = `
  select d.id, d.project_id, p.name as project_name, d.title, d.description, d.status, d.due_date::text as due_date,
    d.file_name, d.file_size::text as file_size, d.client_note, d.submitted_at, d.responded_at
  from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
  where ${visibleProjects} and d.client_visible`;

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** The portal side of the session check. Not cached, so a suspended login is shut out on its next request. */
export async function getPortalAccess(userId: string): Promise<PortalAccess | null> {
  const row = await queryOne<{ client_id: string; client_name: string; name: string; image: string | null; status: PortalUserStatus; staff: boolean; permissions: PortalPermission[] }>(
    `select pu.client_id, coalesce(c.company, c.name) as client_name, u.name, u.image, pu.status, pu.permissions,
       exists (select 1 from ${ADMINS_TABLE} a where a.user_id = pu.user_id) as staff
     from ${PORTAL_USERS_TABLE} pu join ${CLIENTS_TABLE} c on c.id = pu.client_id join ${USERS_TABLE} u on u.id = pu.user_id
     where pu.user_id = $1`,
    [userId],
  );
  return row
    ? { clientId: row.client_id, clientName: row.client_name, name: row.name, image: row.image, status: row.status, staff: row.staff, permissions: row.permissions }
    : null;
}

/** Used by the portal login so only active client logins can start a session there. */
export async function isPortalEmail(email: string): Promise<boolean> {
  const row = await queryOne<{ ok: boolean }>(
    `select true as ok from ${USERS_TABLE} u join ${PORTAL_USERS_TABLE} pu on pu.user_id = u.id
     where u.email = $1 and pu.status = 'active' and not exists (select 1 from ${ADMINS_TABLE} a where a.user_id = u.id)`,
    [email],
  );
  return Boolean(row);
}

/** Notes the sign-in on the login and in the activity log, as the client. */
export async function recordPortalLogin(email: string): Promise<void> {
  await transaction(async (client) => {
    const row = await queryOne<{ user_id: string; client_id: string }>(
      `update ${PORTAL_USERS_TABLE} pu set last_login_at = now() from ${USERS_TABLE} u
       where u.id = pu.user_id and u.email = $1 returning pu.user_id, pu.client_id`,
      [email],
      client,
    );
    if (!row) return;
    await logActivity(
      client,
      { userId: row.user_id, email, type: "client" },
      { action: "login", entityType: "client", entityId: row.client_id, summary: `${email} signed in to the client portal` },
    );
  });
}

/**
 * Forgot password, for now: the team is told so someone can reset it. Says nothing about whether the
 * address has a login, so the form can't be used to find out who is a client.
 */
export async function requestPortalPasswordHelp(email: string): Promise<void> {
  await transaction(async (client) => {
    const row = await queryOne<{ user_id: string; name: string; client_id: string; client_name: string }>(
      `select u.id as user_id, u.name, pu.client_id, coalesce(c.company, c.name) as client_name
       from ${USERS_TABLE} u
       join ${PORTAL_USERS_TABLE} pu on pu.user_id = u.id
       join ${CLIENTS_TABLE} c on c.id = pu.client_id
       where u.email = $1 and pu.status = 'active'`,
      [email],
      client,
    );
    if (!row) return;
    await notify(
      client,
      { permission: "clients:edit" },
      {
        type: "system",
        title: `${row.name} needs a portal password reset`,
        message: `${email} (${row.client_name}) asked for a new password. Send them a password link from the client's Portal access card.`,
        link: `/admin/clients/${row.client_id}`,
      },
    );
    await logActivity(
      client,
      { userId: row.user_id, email, type: "client" },
      { action: "password", entityType: "client", entityId: row.client_id, summary: `${email} asked for a portal password reset` },
    );
  });
}

/** The Overview page: headline numbers, projects, what happened lately and what needs the client. */
export async function getPortalOverview(actor: PortalActor): Promise<PortalOverview> {
  const params = [actor.clientId];
  const [stats, deadline, projects, events] = await Promise.all([
    queryOne<PortalStatsRow>(
      `select
         (select count(*)::int from ${PROJECTS_TABLE} p where ${visibleProjects} and p.status = 'active') as active_projects,
         (select coalesce(sum(per_thread.unread), 0)::int from (
           select (${UNREAD_MESSAGES_SQL}) as unread from ${MESSAGE_THREADS_TABLE} t where t.client_id = $1 and ${shownToClient("t")}) per_thread)
           as unread_messages,
         (select coalesce(round(avg(p.progress)), 0)::int from ${PROJECTS_TABLE} p where ${visibleProjects} and p.status = 'active') as avg_progress,
         (select count(*)::int from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
           where ${visibleProjects} and d.client_visible and d.status = 'awaiting_approval') as awaiting_approval`,
      [actor.clientId, actor.userId],
    ),
    queryOne<PortalDeadlineRow>(
      `select label, due_date::text as due_date from (
         select p.name as label, p.due_date from ${PROJECTS_TABLE} p
         where ${visibleProjects} and p.status in ('planning', 'active', 'on_hold') and p.due_date >= current_date
         union all
         select d.title, d.due_date from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
         where ${visibleProjects} and p.status <> 'cancelled' and d.client_visible and d.status <> 'approved' and d.due_date >= current_date
       ) upcoming order by due_date limit 1`,
      params,
    ),
    query<PortalProjectRow>(
      `select p.id, p.name, p.summary, p.status, p.progress, p.start_date::text as start_date, p.due_date::text as due_date from ${PROJECTS_TABLE} p
       where ${visibleProjects} and p.status <> 'cancelled'
       order by (p.status = 'active') desc, (p.status = 'completed'), p.due_date nulls last limit 6`,
      params,
    ),
    query<PortalEventRow>(
      `select kind, label, at from (
         select 'deliverable_ready' as kind, d.title as label, d.submitted_at as at
         from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
         where ${visibleProjects} and d.client_visible and d.submitted_at is not null
         union all
         select 'deliverable_approved', d.title, d.approved_at
         from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
         where ${visibleProjects} and d.client_visible and d.approved_at is not null
         union all
         select 'milestone_done', m.title || ' · ' || p.name, m.completed_at
         from ${MILESTONES_TABLE} m join ${PROJECTS_TABLE} p on p.id = m.project_id
         where ${visibleProjects} and m.client_visible and m.completed_at is not null and $2
       ) events order by at desc limit 8`,
      [actor.clientId, portalCan(actor, "milestones")],
    ),
  ]);

  // A login only hears about the parts of the portal it can open.
  const awaiting = portalCan(actor, "approvals") ? (stats?.awaiting_approval ?? 0) : 0;
  const messages = portalCan(actor, "messages") ? (stats?.unread_messages ?? 0) : 0;
  const nextDeadline = deadline ? { label: deadline.label, date: deadline.due_date } : null;
  const soon = nextDeadline && new Date(nextDeadline.date).getTime() - Date.now() <= UPCOMING_DAYS * 86_400_000;

  const alerts: PortalAlert[] = [];
  if (awaiting) {
    alerts.push({ tone: "accent", message: `${plural(awaiting, "deliverable is", "deliverables are")} ready for your approval.`, href: "/portal/deliverables" });
  }
  if (messages) {
    alerts.push({ tone: "accent", message: `${plural(messages, "new message")} from the team.`, href: "/portal/messages" });
  }
  if (nextDeadline && soon) {
    alerts.push({ tone: "warning", message: `${nextDeadline.label} is due on ${formatDate(nextDeadline.date)}.`, href: "/portal/projects" });
  }

  return {
    activeProjects: stats?.active_projects ?? 0,
    avgProgress: stats?.avg_progress ?? 0,
    awaitingApproval: awaiting,
    unreadMessages: messages,
    nextDeadline,
    projects: projects.map(toClientProject),
    activity: events.map(toPortalEvent),
    alerts,
  };
}

/** Every project the client may see, current work first. */
export async function listPortalProjects(actor: PortalActor): Promise<ClientProject[]> {
  const rows = await query<PortalProjectRow>(
    `select p.id, p.name, p.summary, p.status, p.progress, p.start_date::text as start_date, p.due_date::text as due_date from ${PROJECTS_TABLE} p
     where ${visibleProjects} and p.status <> 'cancelled'
     order by (p.status = 'active') desc, (p.status = 'completed'), p.due_date nulls last, p.created_at desc`,
    [actor.clientId],
  );
  return rows.map(toClientProject);
}

/** One project with its deliverables, milestones and team, or null when it isn't the client's (the page answers 404 either way). */
export async function getPortalProject(actor: PortalActor, id: string): Promise<ClientProjectDetail | null> {
  const params = [actor.clientId, id];
  const showMilestones = portalCan(actor, "milestones");
  const [project, deliverables, milestones, team, recentlyDone, meetings] = await Promise.all([
    queryOne<PortalProjectRow>(
      `select p.id, p.name, p.summary, p.status, p.progress, p.start_date::text as start_date, p.due_date::text as due_date from ${PROJECTS_TABLE} p
       where ${visibleProjects} and p.id = $2`,
      params,
    ),
    query<PortalDeliverableRow>(`${selectDeliverables} and d.project_id = $2 order by d.due_date nulls last, d.created_at`, params),
    showMilestones ? query<PortalMilestoneRow>(
      `select m.id, m.title, m.description, m.due_date::text as due_date, m.completed_at from ${MILESTONES_TABLE} m
       join ${PROJECTS_TABLE} p on p.id = m.project_id
       where ${visibleProjects} and m.project_id = $2 and m.client_visible
       order by m.position, m.due_date nulls last, m.created_at`,
      params,
    ) : [],
    query<PortalTeamRow>(
      `select u.name, pm.role from ${PROJECT_MEMBERS_TABLE} pm
       join ${PROJECTS_TABLE} p on p.id = pm.project_id
       join ${USERS_TABLE} u on u.id = pm.user_id
       where ${visibleProjects} and pm.project_id = $2
       order by pm.created_at, u.name`,
      params,
    ),
    showMilestones ? query<PortalMilestoneRow>(
      `select m.id, m.title, m.description, m.due_date::text as due_date, m.completed_at from ${MILESTONES_TABLE} m
       join ${PROJECTS_TABLE} p on p.id = m.project_id
       where ${visibleProjects} and m.project_id = $2 and m.client_visible and m.completed_at > now() - make_interval(days => $3)
       order by m.completed_at desc`,
      [...params, RECENT_PROGRESS_DAYS],
    ) : [],
    portalCan(actor, "meetings") ? query<PortalMeetingRow>(
      `select m.id, m.project_id, p.name as project_name, m.title, m.starts_at, m.ends_at, m.meeting_url, m.status, m.client_booked, true as upcoming
       from ${MEETINGS_TABLE} m join ${PROJECTS_TABLE} p on p.id = m.project_id
       where ${visibleProjects} and m.client_id = $1 and m.project_id = $2 and m.status = 'scheduled' and m.ends_at > now()
       order by m.starts_at limit $3`,
      [...params, UPCOMING_MEETINGS_SHOWN],
    ) : [],
  ]);
  if (!project) return null;
  const detail = {
    ...toClientProject(project),
    deliverables: deliverables.map(toClientDeliverable),
    milestones: milestones.map(toClientMilestone),
    team: team.map(toClientTeamMember),
  };
  return {
    ...detail,
    latest: {
      done: recentlyDone.map(toClientMilestone),
      next: detail.milestones.find((milestone) => !milestone.completedAt) ?? null,
      awaitingYou: detail.deliverables.filter((deliverable) => deliverable.status === "awaiting_approval"),
      meetings: meetings.map(toClientMeeting),
    },
  };
}

/** Every deliverable the client may see, what needs their review first. Work on cancelled projects is left out. */
export async function listPortalDeliverables(actor: PortalActor): Promise<ClientDeliverable[]> {
  const rows = await query<PortalDeliverableRow>(
    `${selectDeliverables} and p.status <> 'cancelled'
     order by (d.status = 'awaiting_approval') desc, (d.status = 'approved'), d.due_date nulls last, d.created_at desc`,
    [actor.clientId],
  );
  return rows.map(toClientDeliverable);
}

/**
 * The client approves a deliverable or asks for changes. Only one that is waiting for their review can be
 * answered. Logged as the client, and the team is told.
 */
export async function respondToDeliverable(actor: PortalActor, id: string, decision: DeliverableDecision, note: string | null): Promise<void> {
  assertPortalCan(actor, "approvals");
  const answered = await transaction(async (client) => {
    const row = await queryOne<{ title: string; status: DeliverableStatus; project_id: string; project_name: string }>(
      `select d.title, d.status, d.project_id, p.name as project_name from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
       where ${visibleProjects} and d.client_visible and d.id = $2 for update of d`,
      [actor.clientId, id],
      client,
    );
    if (!row) throw new NotFoundError();
    if (row.status !== "awaiting_approval") {
      throw new ConflictError(row.status === "approved" ? "You've already approved this." : "This isn't waiting for your review any more.");
    }
    const approved = decision === "approve";
    await query(
      approved
        ? `update ${DELIVERABLES_TABLE} set status = 'approved', approved_at = now(), responded_at = now(), client_note = null where id = $1`
        : `update ${DELIVERABLES_TABLE} set status = 'changes_requested', responded_at = now(), client_note = $2 where id = $1`,
      approved ? [id] : [id, note],
      client,
    );
    const what = approved ? `approved ${row.title}` : `asked for changes to ${row.title}`;
    await logActivity(client, toClientActivityActor(actor), {
      action: "respond",
      entityType: "deliverable",
      entityId: id,
      projectId: row.project_id,
      summary: `${actor.name} (${actor.clientName}) ${what} on ${row.project_name}`,
    });
    await notify(
      client,
      { permission: "deliverables:edit" },
      { type: "deliverable", title: `${actor.clientName} ${what}`, message: note ?? row.project_name, link: `/admin/projects/${row.project_id}?tab=files` },
    );
    return { ...row, approved, what };
  });
  await sendTeamAlert(
    "team_alert",
    {
      subject: `${answered.approved ? "✅" : "✏️"} ${actor.clientName} ${answered.what}`,
      heading: answered.approved ? `${answered.title} approved` : `Changes asked for on ${answered.title}`,
      preheader: `${actor.name} (${actor.clientName}) on ${answered.project_name}`,
      facts: [
        ["Deliverable", answered.title],
        ["Project", answered.project_name],
        ["From", `${actor.name} (${actor.clientName})`],
      ],
      message: answered.approved ? null : note,
      link: new URL(`/admin/projects/${answered.project_id}?tab=files`, siteUrl).toString(),
      linkLabel: "Open the project",
      replyTo: actor.email,
    },
    { projectId: answered.project_id, clientId: actor.clientId },
  );
}

/** A short-lived download link for a deliverable's file, or null when it isn't the client's or has no file. */
export async function getPortalDeliverableFileUrl(actor: PortalActor, id: string): Promise<string | null> {
  const row = await queryOne<{ file_path: string | null; file_name: string | null }>(
    `select d.file_path, d.file_name from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
     where ${visibleProjects} and d.client_visible and d.id = $2`,
    [actor.clientId, id],
  );
  if (!row?.file_path) return null;
  return signedDownloadUrl(privateBucket(), row.file_path, row.file_name ?? "deliverable", 120);
}
