import "server-only";
import { query, queryOne, transaction } from "@/lib/db";
import { formatPounds } from "@/lib/billing";
import { formatDate } from "@/lib/utils";
import { INVOICES_TABLE, PAYMENTS_TABLE, PROPOSALS_TABLE } from "@/models/billing";
import { CLIENTS_TABLE, LEADS_TABLE } from "@/models/crm";
import { DELIVERABLES_TABLE, PORTAL_USERS_TABLE, PROJECTS_TABLE, toClientDeliverable, toClientProject, toPortalEvent } from "@/models/portal";
import { ADMINS_TABLE, USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { notify } from "@/services/notifications";
import type { PortalAccess, PortalActor } from "@/types/auth";
import type {
  ClientProject,
  ClientProjectDetail,
  PortalAlert,
  PortalDeadlineRow,
  PortalDeliverableRow,
  PortalEventRow,
  PortalOverview,
  PortalProjectRow,
  PortalStatsRow,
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

/** Proposals for the client, addressed to them or to a lead that became them. Drafts never show. */
const visibleProposals = `pr.status <> 'draft' and (pr.client_id = $1 or pr.lead_id in (select id from ${LEADS_TABLE} where client_id = $1))`;

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** The portal side of the session check. Not cached, so a suspended login is shut out on its next request. */
export async function getPortalAccess(userId: string): Promise<PortalAccess | null> {
  const row = await queryOne<{ client_id: string; client_name: string; status: PortalUserStatus; staff: boolean }>(
    `select pu.client_id, coalesce(c.company, c.name) as client_name, pu.status,
       exists (select 1 from ${ADMINS_TABLE} a where a.user_id = pu.user_id) as staff
     from ${PORTAL_USERS_TABLE} pu join ${CLIENTS_TABLE} c on c.id = pu.client_id
     where pu.user_id = $1`,
    [userId],
  );
  return row ? { clientId: row.client_id, clientName: row.client_name, status: row.status, staff: row.staff } : null;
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
         (select coalesce(round(avg(p.progress)), 0)::int from ${PROJECTS_TABLE} p where ${visibleProjects} and p.status = 'active') as avg_progress,
         (select coalesce(sum(i.total - i.amount_paid), 0) from ${INVOICES_TABLE} i where i.client_id = $1 and i.status = 'sent') as outstanding,
         (select count(*)::int from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
           where ${visibleProjects} and d.client_visible and d.status = 'awaiting_approval') as awaiting_approval,
         (select count(*)::int from ${INVOICES_TABLE} i where i.client_id = $1 and i.status = 'sent' and i.due_date < current_date) as overdue_invoices,
         (select coalesce(sum(i.total - i.amount_paid), 0) from ${INVOICES_TABLE} i
           where i.client_id = $1 and i.status = 'sent' and i.due_date < current_date) as overdue_amount,
         (select count(*)::int from ${PROPOSALS_TABLE} pr
           where ${visibleProposals} and pr.status in ('sent', 'viewed') and pr.valid_until >= current_date) as open_proposals`,
      params,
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
      `select kind, label, amount, at from (
         select 'invoice_sent' as kind, i.number as label, i.total::text as amount, i.sent_at as at
         from ${INVOICES_TABLE} i where i.client_id = $1 and i.status in ('sent', 'paid') and i.sent_at is not null
         union all
         select 'payment', i.number, pay.amount::text, pay.created_at
         from ${PAYMENTS_TABLE} pay join ${INVOICES_TABLE} i on i.id = pay.invoice_id where i.client_id = $1 and i.status in ('sent', 'paid')
         union all
         select 'proposal_sent', pr.number || ' · ' || pr.title, null, pr.sent_at
         from ${PROPOSALS_TABLE} pr where ${visibleProposals} and pr.sent_at is not null
         union all
         select case pr.status when 'accepted' then 'proposal_accepted' else 'proposal_declined' end, pr.number || ' · ' || pr.title, null, pr.responded_at
         from ${PROPOSALS_TABLE} pr where ${visibleProposals} and pr.status in ('accepted', 'rejected') and pr.responded_at is not null
         union all
         select 'deliverable_ready', d.title, null, d.submitted_at
         from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
         where ${visibleProjects} and d.client_visible and d.submitted_at is not null
         union all
         select 'deliverable_approved', d.title, null, d.approved_at
         from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id
         where ${visibleProjects} and d.client_visible and d.approved_at is not null
       ) events order by at desc limit 8`,
      params,
    ),
  ]);

  const counts = {
    awaiting: stats?.awaiting_approval ?? 0,
    overdue: stats?.overdue_invoices ?? 0,
    proposals: stats?.open_proposals ?? 0,
  };
  const nextDeadline = deadline ? { label: deadline.label, date: deadline.due_date } : null;
  const soon = nextDeadline && new Date(nextDeadline.date).getTime() - Date.now() <= UPCOMING_DAYS * 86_400_000;

  const alerts: PortalAlert[] = [];
  if (counts.overdue) {
    alerts.push({
      tone: "danger",
      message: `${plural(counts.overdue, "invoice is", "invoices are")} past the due date: ${formatPounds(Number(stats?.overdue_amount ?? 0))} to pay.`,
      href: "/portal/invoices",
    });
  }
  if (counts.awaiting) {
    alerts.push({ tone: "accent", message: `${plural(counts.awaiting, "deliverable is", "deliverables are")} ready for your approval.`, href: "/portal/deliverables" });
  }
  if (counts.proposals) {
    alerts.push({ tone: "accent", message: `${plural(counts.proposals, "proposal is", "proposals are")} waiting for your answer.`, href: "/portal/proposals" });
  }
  if (nextDeadline && soon) {
    alerts.push({ tone: "warning", message: `${nextDeadline.label} is due on ${formatDate(nextDeadline.date)}.`, href: "/portal/projects" });
  }

  return {
    activeProjects: stats?.active_projects ?? 0,
    avgProgress: stats?.avg_progress ?? 0,
    outstanding: Number(stats?.outstanding ?? 0),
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

/** One project and its deliverables, or null when it isn't the client's (the page answers 404 either way). */
export async function getPortalProject(actor: PortalActor, id: string): Promise<ClientProjectDetail | null> {
  const [project, deliverables] = await Promise.all([
    queryOne<PortalProjectRow>(
      `select p.id, p.name, p.summary, p.status, p.progress, p.start_date::text as start_date, p.due_date::text as due_date from ${PROJECTS_TABLE} p
       where ${visibleProjects} and p.id = $2`,
      [actor.clientId, id],
    ),
    query<PortalDeliverableRow>(
      `select d.id, d.title, d.description, d.status, d.due_date::text as due_date from ${DELIVERABLES_TABLE} d
       join ${PROJECTS_TABLE} p on p.id = d.project_id
       where ${visibleProjects} and d.project_id = $2 and d.client_visible
       order by d.due_date nulls last, d.created_at`,
      [actor.clientId, id],
    ),
  ]);
  return project ? { ...toClientProject(project), deliverables: deliverables.map(toClientDeliverable) } : null;
}
