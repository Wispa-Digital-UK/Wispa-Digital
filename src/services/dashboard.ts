import "server-only";
import { cache } from "react";
import { query, queryOne } from "@/lib/db";
import { can } from "@/lib/permissions";
import { listedSql } from "@/models/archive";
import type { AdminActor } from "@/types/auth";
import type { DashboardCounts, DashboardTrends, NavCounts, PriorityCounts } from "@/types/services";

export async function getDashboardCounts(_actor: AdminActor): Promise<DashboardCounts> {
  const row = await queryOne<DashboardCounts>(`
    select
      (select count(*)::int from contact_enquiries where status = 'new') as "newEnquiries",
      (select count(*)::int from job_applications a where a.status = 'new' and ${listedSql("a")}) as "newApplications",
      (select count(*)::int from blog_posts where status = 'published' and published_at <= now()) as "publishedPosts",
      (select count(*)::int from blog_posts where status = 'published' and published_at > now()) as "scheduledPosts",
      (select count(*)::int from blog_posts where status = 'draft') as "draftPosts",
      (select count(*)::int from case_studies where is_published) as "publishedCaseStudies",
      (select count(*)::int from services where is_published) as "publishedServices",
      (select count(*)::int from job_openings where status = 'open') as "openJobs",
      (select count(*)::int from media) as "mediaFiles"
  `);
  if (!row) throw new Error("Dashboard query returned no row");
  return row;
}

/** Days the dashboard's charts cover, today included. */
export const TREND_DAYS = 14;

/** New enquiries, applications, published posts and admin edits per day over the last two weeks. */
export async function getDashboardTrends(_actor: AdminActor): Promise<DashboardTrends> {
  const rows = await query<{ day: string; enquiries: number; applications: number; posts: number; edits: number }>(
    `with days as (
       select generate_series(current_date - ($1::int - 1), current_date, interval '1 day')::date as day
     )
     select to_char(d.day, 'YYYY-MM-DD') as day,
       (select count(*)::int from contact_enquiries e where e.created_at >= d.day and e.created_at < d.day + 1) as enquiries,
       (select count(*)::int from job_applications a where a.joined_to is null and a.created_at >= d.day and a.created_at < d.day + 1) as applications,
       (select count(*)::int from blog_posts p
         where p.status = 'published' and p.published_at >= d.day and p.published_at < d.day + 1 and p.published_at <= now()) as posts,
       (select count(*)::int from activity_log l where l.created_at >= d.day and l.created_at < d.day + 1) as edits
     from days d
     order by d.day`,
    [TREND_DAYS],
  );
  return {
    days: rows.map((row) => row.day),
    enquiries: rows.map((row) => row.enquiries),
    applications: rows.map((row) => row.applications),
    posts: rows.map((row) => row.posts),
    edits: rows.map((row) => row.edits),
  };
}

/**
 * The sidebar's badges: what is waiting in each section the actor can open (zero for the rest). One query,
 * shared per request by the desktop sidebar and the mobile menu.
 */
export const getNavCounts = cache(async (actor: AdminActor): Promise<NavCounts> => {
  const row = await queryOne<NavCounts>(
    `select
       case when $1 then (select count(*)::int from contact_enquiries where status = 'new') else 0 end as enquiries,
       case when $2 then (select count(*)::int from job_applications a where a.status = 'new' and ${listedSql("a")}) else 0 end as applications,
       case when $3 then (select count(*)::int from leads where stage = 'new') else 0 end as leads,
       case when $4 then (select count(distinct t.project_id)::int from message_threads t where exists (
         select 1 from messages m where m.thread_id = t.id and m.author_type = 'client'
           and m.created_at > coalesce((select r.read_at from message_reads r where r.thread_id = t.id and r.user_id = $5), '-infinity'))) else 0 end as messages`,
    [can(actor, "enquiries:view"), can(actor, "applicants:view"), can(actor, "leads:view"), can(actor, "messages:view"), actor.userId],
  );
  return row ?? { enquiries: 0, applications: 0, leads: 0, messages: 0 };
});

/** How far ahead a project's due date counts as coming up. */
export const DEADLINE_DAYS = 7;

/**
 * What waits on the team beyond the inbox counts the dashboard already reads, counted in projects: ones where the
 * client wrote last in a conversation (internal notes aside), ones with deliverables the client sent back or hasn't
 * answered, and ones due within a week or overdue. One query; a count the actor's role can't see stays zero.
 */
export async function getPriorityCounts(actor: AdminActor): Promise<PriorityCounts> {
  const row = await queryOne<PriorityCounts>(
    `select
       case when $1 then (select count(distinct t.project_id)::int from message_threads t where (
         select m.author_type from messages m where m.thread_id = t.id and not m.internal order by m.created_at desc limit 1) = 'client') else 0 end as "awaitingReply",
       case when $2 then (select count(*)::int from deliverables where status = 'changes_requested') else 0 end as "changesRequested",
       case when $2 then (select count(*)::int from deliverables where status = 'awaiting_approval') else 0 end as "awaitingApproval",
       case when $3 then (select count(*)::int from projects where status in ('planning', 'active') and due_date < current_date) else 0 end as "projectsOverdue",
       case when $3 then (select count(*)::int from projects
         where status in ('planning', 'active') and due_date >= current_date and due_date < current_date + $4::int) else 0 end as "projectsDue",
       case when $1 then (select count(*)::int from message_threads t where t.project_id is null and (
         select m.author_type from messages m where m.thread_id = t.id and not m.internal order by m.created_at desc limit 1) = 'client') else 0 end as "unassignedReplies",
       case when $5 then (select count(*)::int from team_member_requests where status = 'pending') else 0 end as "teamRequests",
       case when $5 then (select client_id from team_member_requests where status = 'pending' order by created_at limit 1) end as "teamRequestClient"`,
    [can(actor, "messages:view"), can(actor, "deliverables:view"), can(actor, "projects:view"), DEADLINE_DAYS, can(actor, "clients:edit")],
  );
  return row ?? { awaitingReply: 0, changesRequested: 0, awaitingApproval: 0, projectsOverdue: 0, projectsDue: 0, unassignedReplies: 0, teamRequests: 0, teamRequestClient: null };
}
