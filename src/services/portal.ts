import "server-only";
import { randomUUID } from "node:crypto";
import { DELIVERABLE_REQUEST_LIMIT } from "@/config/portal";
import { PROJECT_FILE_RULES } from "@/config/projects";
import { siteUrl } from "@/config/site";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertPortalCan, portalCan } from "@/lib/portal-permissions";
import { createSignedUpload, privateBucket, removeObjects, signedDownloadUrl } from "@/lib/storage";
import { checkStoredUpload, safeFileName } from "@/lib/stored-upload";
import { formatDate } from "@/lib/dates";
import { dueClause, dueSoon } from "@/lib/portal-story";
import { CLIENTS_TABLE } from "@/models/crm";
import {
  changesFolder,
  CLIENT_DOCUMENTS_TABLE,
  DELIVERABLE_REQUESTS_JSON,
  DELIVERABLE_REQUESTS_TABLE,
  DELIVERABLES_TABLE,
  MESSAGE_THREADS_TABLE,
  MILESTONES_TABLE,
  PORTAL_USERS_TABLE,
  PROJECT_MEMBERS_TABLE,
  PROJECTS_TABLE,
  sharedByClient,
  shownToClient,
  toClientActivityActor,
  toClientDeliverable,
  toClientMeeting,
  toClientMilestone,
  toClientProjectCard,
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
  ClientMeeting,
  ClientProjectCard,
  ClientProjectDetail,
  DeliverableStatus,
  PortalDeadlineRow,
  PortalDeliverableRow,
  PortalEvent,
  PortalEventRow,
  PortalMeetingRow,
  PortalMilestoneRow,
  PortalNextStep,
  PortalOverview,
  PortalProjectCardRow,
  PortalStatsRow,
  PortalTeamRow,
  PortalUserStatus,
  PortalWaitingRow,
} from "@/types/models/portal";
import type { SignedUpload } from "@/types/services";
import type { DeliverableRequestInput, DeliverableResponseInput } from "@/types/validations";

/*
 * Everything a client sees on /portal. Tenant isolation: every query is scoped to `actor.clientId`, which
 * comes from the session's portal_users row (see requireClientSession). No function here takes a client id
 * from its caller, and a record that belongs to someone else reads as not found. Queries select only
 * client-safe columns; budgets, internal notes and team details are never read.
 */

/** Projects the client may see. `$1` is the client id. */
const visibleProjects = `p.client_id = $1 and p.client_visible`;

/** Deliverables the client may see, with their project's name. `$1` is the client id. */
const selectDeliverables = `
  select d.id, d.project_id, p.name as project_name, d.title, d.description, d.status, d.due_date::text as due_date,
    d.file_name, d.file_size::text as file_size, d.client_note, d.client_file_name, d.client_file_size::text as client_file_size,
    ${DELIVERABLE_REQUESTS_JSON} as requests, d.submitted_at, d.responded_at, d.approved_at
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

/**
 * Projects as their cards show them: steps done of all and the next one, deliverables waiting for review, the team's
 * names and when anything on them last changed. Current work first; cancelled projects are left out.
 */
async function projectCards(actor: PortalActor, id: string | null = null): Promise<ClientProjectCard[]> {
  const rows = await query<PortalProjectCardRow>(
    `select p.id, p.name, p.summary, p.status, p.progress, p.start_date::text as start_date, p.due_date::text as due_date, p.updated_at,
       ms.total as milestones_total, ms.done as milestones_done, ms.last_done as milestone_last_done, nx.title as next_title, nx.due_date::text as next_due,
       dl.awaiting, dl.changed as deliverable_changed, tm.names as team
     from ${PROJECTS_TABLE} p
     cross join lateral (
       select count(*)::int as total, count(m.completed_at)::int as done, max(m.completed_at) as last_done
       from ${MILESTONES_TABLE} m where m.project_id = p.id and m.client_visible
     ) ms
     left join lateral (
       select m.title, m.due_date from ${MILESTONES_TABLE} m where m.project_id = p.id and m.client_visible and m.completed_at is null
       order by m.position, m.due_date nulls last, m.created_at limit 1
     ) nx on true
     cross join lateral (
       select count(*) filter (where d.status = 'awaiting_approval')::int as awaiting, max(d.updated_at) as changed
       from ${DELIVERABLES_TABLE} d where d.project_id = p.id and d.client_visible
     ) dl
     cross join lateral (
       select array_agg(u.name order by pm.created_at, u.name) as names
       from ${PROJECT_MEMBERS_TABLE} pm join ${USERS_TABLE} u on u.id = pm.user_id where pm.project_id = p.id
     ) tm
     where ${visibleProjects} and p.status <> 'cancelled' and ($2::uuid is null or p.id = $2)
     order by (p.status = 'active') desc, (p.status = 'completed'), p.due_date nulls last, p.created_at desc`,
    [actor.clientId, id],
  );
  const canApprove = portalCan(actor, "approvals");
  return rows.map((row) => ({ ...toClientProjectCard(row, portalCan(actor, "milestones")), awaitingYou: canApprove ? row.awaiting : 0 }));
}

/**
 * What happened lately, newest first, on every project or one: work shared and answered, steps finished and files
 * shared. A login only hears about the parts of the portal it can open.
 */
async function portalEvents(actor: PortalActor, projectId: string | null, limit: number): Promise<PortalEvent[]> {
  const rows = await query<PortalEventRow>(
    `select kind, title, project_id, project_name, at from (
       select 'deliverable_ready' as kind, d.title, p.id as project_id, p.name as project_name, d.submitted_at as at
       from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
       where ${visibleProjects} and d.client_visible and d.submitted_at is not null
       union all
       select 'deliverable_approved', d.title, p.id, p.name, d.approved_at
       from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
       where ${visibleProjects} and d.client_visible and d.approved_at is not null
       union all
       select 'changes_requested', d.title, p.id, p.name, d.responded_at
       from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
       where ${visibleProjects} and d.client_visible and d.status = 'changes_requested' and d.responded_at is not null
       union all
       select 'milestone_done', m.title, p.id, p.name, m.completed_at
       from ${MILESTONES_TABLE} m join ${PROJECTS_TABLE} p on p.id = m.project_id
       where ${visibleProjects} and m.client_visible and m.completed_at is not null and $2
       union all
       select case when ${sharedByClient("cd")} then 'document_shared_by_you' else 'document_shared' end, cd.title, p.id, p.name, cd.created_at
       from ${CLIENT_DOCUMENTS_TABLE} cd join ${PROJECTS_TABLE} p on p.id = cd.project_id
       where ${visibleProjects} and cd.client_id = $1 and cd.client_visible and $3
     ) events
     where $4::uuid is null or project_id = $4
     order by at desc limit $5`,
    [actor.clientId, portalCan(actor, "milestones"), portalCan(actor, "documents"), projectId, limit],
  );
  return rows.map(toPortalEvent);
}

/** The next meeting, on any project or one; null when there is none or the login may not see meetings. */
async function nextPortalMeeting(actor: PortalActor, projectId: string | null): Promise<ClientMeeting | null> {
  if (!portalCan(actor, "meetings")) return null;
  const row = await queryOne<PortalMeetingRow>(
    `select m.id, m.project_id, p.name as project_name, m.title, m.starts_at, m.ends_at, m.meeting_url, m.status, m.client_booked, true as upcoming,
       m.client_notes, m.cal_booking_uid
     from ${MEETINGS_TABLE} m join ${PROJECTS_TABLE} p on p.id = m.project_id
     where ${visibleProjects} and m.client_id = $1 and m.status = 'scheduled' and m.ends_at > now() and ($2::uuid is null or m.project_id = $2)
     order by m.starts_at limit 1`,
    [actor.clientId, projectId],
  );
  return row ? toClientMeeting(row) : null;
}

/** How many next steps name a deliverable to review before the rest are summed up as "and N more". */
const WAITING_SHOWN = 3;

/** The Overview page: what the client could do next, the next meeting, their projects and what happened lately. */
export async function getPortalOverview(actor: PortalActor): Promise<PortalOverview> {
  const params = [actor.clientId];
  const canApprove = portalCan(actor, "approvals");
  const [stats, deadline, waiting, projects, activity, nextMeeting] = await Promise.all([
    queryOne<PortalStatsRow>(
      `select
         (select coalesce(sum(per_thread.unread), 0)::int from (
           select (${UNREAD_MESSAGES_SQL}) as unread from ${MESSAGE_THREADS_TABLE} t where t.client_id = $1 and ${shownToClient("t")}) per_thread)
           as unread_messages,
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
    canApprove
      ? query<PortalWaitingRow>(
          `select d.id, d.title, p.id as project_id, p.name as project_name, d.submitted_at
           from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
           where ${visibleProjects} and d.client_visible and d.status = 'awaiting_approval'
           order by d.submitted_at desc nulls last limit ${WAITING_SHOWN}`,
          params,
        )
      : [],
    projectCards(actor),
    portalEvents(actor, null, 8),
    nextPortalMeeting(actor, null),
  ]);

  // A login only hears about the parts of the portal it can open.
  const awaiting = canApprove ? (stats?.awaiting_approval ?? 0) : 0;
  const messages = portalCan(actor, "messages") ? (stats?.unread_messages ?? 0) : 0;
  const nextSteps: PortalNextStep[] = waiting.map((item) => ({
    tone: "accent",
    title: `Review “${item.title}”`,
    detail: item.submitted_at ? `${item.project_name} · shared ${formatDate(item.submitted_at)}` : item.project_name,
    href: `/portal/projects/${item.project_id}#waiting`,
    cta: "Review",
  }));
  if (awaiting > waiting.length) {
    nextSteps.push({ tone: "accent", title: `And ${plural(awaiting - waiting.length, "more piece")} of work to review`, detail: "Everything waiting for you, in one list.", href: "/portal/deliverables", cta: "See all" });
  }
  if (messages) {
    nextSteps.push({ tone: "accent", title: `${plural(messages, "new message")} from your team`, detail: "Read and reply whenever it suits you.", href: "/portal/messages", cta: "Read" });
  }
  if (deadline && dueSoon(deadline.due_date)) {
    nextSteps.push({ tone: "warning", title: `“${deadline.label}” is ${dueClause(deadline.due_date)}`, detail: "Coming up this week.", href: "/portal/projects", cta: "View" });
  }

  return { awaitingApproval: awaiting, unreadMessages: messages, projects, activity, nextSteps, nextMeeting };
}

/** Every project the client may see, as cards, current work first. */
export async function listPortalProjects(actor: PortalActor): Promise<ClientProjectCard[]> {
  return projectCards(actor);
}

/**
 * One project as a story: its steps, deliverables and team, the next meeting and what happened on it. Null when it
 * isn't the client's (the page answers 404 either way).
 */
export async function getPortalProject(actor: PortalActor, id: string): Promise<ClientProjectDetail | null> {
  const params = [actor.clientId, id];
  const showMilestones = portalCan(actor, "milestones");
  const [[card], deliverables, milestones, team, nextMeeting, activity] = await Promise.all([
    projectCards(actor, id),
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
    nextPortalMeeting(actor, id),
    portalEvents(actor, id, 10),
  ]);
  if (!card) return null;
  return {
    id: card.id,
    name: card.name,
    summary: card.summary,
    status: card.status,
    progress: card.progress,
    startDate: card.startDate,
    dueDate: card.dueDate,
    updatedAt: card.updatedAt,
    deliverables: deliverables.map((row) => toClientDeliverable(row, actor.userId)),
    milestones: milestones.map(toClientMilestone),
    team: team.map(toClientTeamMember),
    nextMeeting,
    activity,
  };
}

/** Every deliverable the client may see, what needs their review first. Work on cancelled projects is left out. */
export async function listPortalDeliverables(actor: PortalActor): Promise<ClientDeliverable[]> {
  const rows = await query<PortalDeliverableRow>(
    `${selectDeliverables} and p.status <> 'cancelled'
     order by (d.status = 'awaiting_approval') desc, (d.status = 'approved'), d.due_date nulls last, d.created_at desc`,
    [actor.clientId],
  );
  return rows.map((row) => toClientDeliverable(row, actor.userId));
}

/** A one-time upload URL for a file the client attaches when asking for changes, in their own changes/ folder. */
export async function createChangeFileUpload(actor: PortalActor, filename: string): Promise<SignedUpload> {
  assertPortalCan(actor, "approvals");
  return createSignedUpload(privateBucket(), `${changesFolder(actor.clientId)}${randomUUID()}/${safeFileName(filename, "file")}`);
}

/**
 * The client approves a deliverable or asks for changes, with a file if they like. Only one that is waiting for their
 * review can be answered. Logged as the client, and the team is told. A file from an earlier answer is removed once
 * the new answer is saved; a new one that can't be saved is removed too.
 */
export async function respondToDeliverable(actor: PortalActor, id: string, { decision, note, file }: DeliverableResponseInput): Promise<void> {
  assertPortalCan(actor, "approvals");
  const approved = decision === "approve";
  // The file goes with a request for changes only, and storage's word on its type and size is checked first.
  const attached = !approved && file ? { ...file, size: (await checkStoredUpload(file.path, changesFolder(actor.clientId), PROJECT_FILE_RULES)).size } : null;
  const answered = await transaction(async (client) => {
    const row = await queryOne<{ title: string; status: DeliverableStatus; project_id: string; project_name: string; client_file_path: string | null }>(
      `select d.title, d.status, d.project_id, p.name as project_name, d.client_file_path from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
       where ${visibleProjects} and d.client_visible and d.id = $2 for update of d`,
      [actor.clientId, id],
      client,
    );
    if (!row) throw new NotFoundError();
    if (row.status !== "awaiting_approval") {
      throw new ConflictError(row.status === "approved" ? "You've already approved this." : "This isn't waiting for your review any more.");
    }
    await query(
      approved
        ? `update ${DELIVERABLES_TABLE} set status = 'approved', approved_at = now(), responded_at = now(), client_note = null,
             client_file_path = null, client_file_name = null, client_file_size = null where id = $1`
        : `update ${DELIVERABLES_TABLE} set status = 'changes_requested', responded_at = now(), client_note = $2,
             client_file_path = $3, client_file_name = $4, client_file_size = $5 where id = $1`,
      approved ? [id] : [id, note, attached?.path ?? null, attached?.filename ?? null, attached ? Math.max(attached.size, 1) : null],
      client,
    );
    const what = approved ? `approved ${row.title}` : `asked for changes to ${row.title}`;
    await logActivity(client, toClientActivityActor(actor), {
      action: "respond",
      entityType: "deliverable",
      entityId: id,
      projectId: row.project_id,
      summary: `${actor.name} (${actor.clientName}) ${what} on ${row.project_name}${attached ? ` and attached ${attached.filename}` : ""}`,
    });
    await notify(
      client,
      { permission: "deliverables:edit" },
      { type: "deliverable", title: `${actor.clientName} ${what}`, message: note ?? row.project_name, link: `/admin/projects/${row.project_id}?tab=files` },
    );
    return { ...row, approved, what };
  }).catch(async (error: unknown) => {
    if (attached) await removeObjects(privateBucket(), [attached.path]).catch((failure: unknown) => console.error("[portal] could not remove an unsaved change file", failure));
    throw error;
  });
  if (answered.client_file_path) {
    await removeObjects(privateBucket(), [answered.client_file_path]).catch((error: unknown) => console.error("[portal] could not remove an earlier change file", error));
  }
  await emailTeamAboutAnswer(actor, {
    deliverable: answered,
    what: answered.what,
    heading: answered.approved ? `${answered.title} approved` : `Changes asked for on ${answered.title}`,
    icon: answered.approved ? "✅" : "✏️",
    note: answered.approved ? null : note,
    fileName: attached?.filename ?? null,
  });
}

/**
 * More changes after the client's first answer: while we work on it, or once they've approved it, which sends it back
 * to us as changes asked for. A note and, if they like, a file from their changes/ folder, checked by storage first.
 * The team gets a bell and an email. Refused while the work waits for their review (that has its own buttons) and
 * past DELIVERABLE_REQUEST_LIMIT. Returns whether it reopened approved work.
 */
export async function addDeliverableRequest(actor: PortalActor, id: string, { note, file }: DeliverableRequestInput): Promise<boolean> {
  assertPortalCan(actor, "approvals");
  const attached = file ? { ...file, size: (await checkStoredUpload(file.path, changesFolder(actor.clientId), PROJECT_FILE_RULES)).size } : null;
  const added = await transaction(async (client) => {
    const row = await queryOne<{ title: string; status: DeliverableStatus; project_id: string; project_name: string; requests: number }>(
      `select d.title, d.status, d.project_id, p.name as project_name,
         (select count(*)::int from ${DELIVERABLE_REQUESTS_TABLE} r where r.deliverable_id = d.id) as requests
       from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
       where ${visibleProjects} and d.client_visible and d.id = $2 for update of d`,
      [actor.clientId, id],
      client,
    );
    if (!row) throw new NotFoundError();
    if (row.status === "awaiting_approval") throw new ConflictError("This is waiting for your review. Use Request changes on it instead.");
    if (row.requests >= DELIVERABLE_REQUEST_LIMIT) {
      throw new ConflictError(`This already has ${DELIVERABLE_REQUEST_LIMIT} requests. Send the team a message with anything else.`);
    }
    await query(
      `insert into ${DELIVERABLE_REQUESTS_TABLE} (deliverable_id, author_id, note, file_path, file_name, file_size) values ($1, $2, $3, $4, $5, $6)`,
      [id, actor.userId, note, attached?.path ?? null, attached?.filename ?? null, attached ? Math.max(attached.size, 1) : null],
      client,
    );
    const reopened = row.status === "approved";
    if (reopened) await query(`update ${DELIVERABLES_TABLE} set status = 'changes_requested', approved_at = null, responded_at = now() where id = $1`, [id], client);
    const what = reopened ? `asked for more changes to ${row.title}` : `added more changes to ${row.title}`;
    await logActivity(client, toClientActivityActor(actor), {
      action: "respond",
      entityType: "deliverable",
      entityId: id,
      projectId: row.project_id,
      summary: `${actor.name} (${actor.clientName}) ${what} on ${row.project_name}${attached ? ` and attached ${attached.filename}` : ""}`,
    });
    await notify(
      client,
      { permission: "deliverables:edit" },
      { type: "deliverable", title: `${actor.clientName} ${what}`, message: note, link: `/admin/projects/${row.project_id}?tab=files` },
    );
    return { ...row, reopened, what };
  }).catch(async (error: unknown) => {
    if (attached) await removeObjects(privateBucket(), [attached.path]).catch((failure: unknown) => console.error("[portal] could not remove an unsaved change file", failure));
    throw error;
  });
  await emailTeamAboutAnswer(actor, {
    deliverable: added,
    what: added.what,
    heading: added.reopened ? `More changes asked for on ${added.title}` : `More changes added to ${added.title}`,
    icon: "✏️",
    note,
    fileName: attached?.filename ?? null,
  });
  return added.reopened;
}

/** Emails the team about a client's answer on a deliverable, after it's saved: who, which one, the note and any file. */
async function emailTeamAboutAnswer(
  actor: PortalActor,
  answer: { deliverable: { title: string; project_id: string; project_name: string }; what: string; heading: string; icon: string; note: string | null; fileName: string | null },
): Promise<void> {
  const { deliverable } = answer;
  await sendTeamAlert(
    "team_alert",
    {
      subject: `${answer.icon} ${actor.clientName} ${answer.what}`,
      heading: answer.heading,
      preheader: `${actor.name} (${actor.clientName}) on ${deliverable.project_name}`,
      facts: [
        ["Deliverable", deliverable.title],
        ["Project", deliverable.project_name],
        ["From", `${actor.name} (${actor.clientName})`],
        ...(answer.fileName ? [["File", `${answer.fileName} (on the project's Files tab)`] as [string, string]] : []),
      ],
      message: answer.note,
      link: new URL(`/admin/projects/${deliverable.project_id}?tab=files`, siteUrl).toString(),
      linkLabel: "Open the project",
      replyTo: actor.email,
    },
    { projectId: deliverable.project_id, clientId: actor.clientId },
  );
}

/** A short-lived link to the file attached to one of the client's requests for more changes; null when it isn't theirs. */
export async function getPortalRequestFileUrl(actor: PortalActor, deliverableId: string, requestId: string): Promise<string | null> {
  const row = await queryOne<{ file_path: string | null; file_name: string | null }>(
    `select r.file_path, r.file_name from ${DELIVERABLE_REQUESTS_TABLE} r
     join ${DELIVERABLES_TABLE} d on d.id = r.deliverable_id join ${PROJECTS_TABLE} p on p.id = d.project_id
     where ${visibleProjects} and d.client_visible and d.id = $2 and r.id = $3`,
    [actor.clientId, deliverableId, requestId],
  );
  return row?.file_path ? signedDownloadUrl(privateBucket(), row.file_path, row.file_name ?? "file", 120) : null;
}

/**
 * A short-lived download link for a deliverable's file, or for the file the client attached to their last answer
 * ("yours"). Null when it isn't the client's or there is no such file.
 */
export async function getPortalDeliverableFileUrl(actor: PortalActor, id: string, which: "deliverable" | "yours" = "deliverable"): Promise<string | null> {
  const row = await queryOne<{ file_path: string | null; file_name: string | null; client_file_path: string | null; client_file_name: string | null }>(
    `select d.file_path, d.file_name, d.client_file_path, d.client_file_name from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
     where ${visibleProjects} and d.client_visible and d.id = $2`,
    [actor.clientId, id],
  );
  const [path, name] = which === "yours" ? [row?.client_file_path, row?.client_file_name] : [row?.file_path, row?.file_name];
  if (!path) return null;
  return signedDownloadUrl(privateBucket(), path, name ?? "file", 120);
}
