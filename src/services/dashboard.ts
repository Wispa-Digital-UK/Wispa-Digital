import "server-only";
import { cache } from "react";
import { query, queryOne } from "@/lib/db";
import { can } from "@/lib/permissions";
import type { AdminActor } from "@/types/auth";
import type { DashboardCounts, DashboardTrends, NavCounts } from "@/types/services";

export async function getDashboardCounts(_actor: AdminActor): Promise<DashboardCounts> {
  const row = await queryOne<DashboardCounts>(`
    select
      (select count(*)::int from contact_enquiries where status = 'new') as "newEnquiries",
      (select count(*)::int from job_applications where status = 'new') as "newApplications",
      (select count(*)::int from blog_posts where status = 'published' and published_at <= now()) as "publishedPosts",
      (select count(*)::int from blog_posts where status = 'published' and published_at > now()) as "scheduledPosts",
      (select count(*)::int from blog_posts where status = 'draft') as "draftPosts",
      (select count(*)::int from case_studies where is_published) as "publishedCaseStudies",
      (select count(*)::int from services where is_published) as "publishedServices",
      (select count(*)::int from job_openings where is_open) as "openJobs",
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
       (select count(*)::int from job_applications a where a.created_at >= d.day and a.created_at < d.day + 1) as applications,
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
       case when $2 then (select count(*)::int from job_applications where status = 'new') else 0 end as applications,
       case when $3 then (select count(*)::int from leads where stage = 'new') else 0 end as leads,
       case when $4 then (select count(*)::int from invoices where status = 'sent' and due_date < current_date) else 0 end as invoices`,
    [can(actor, "enquiries:view"), can(actor, "careers:view"), can(actor, "leads:view"), can(actor, "invoices:view")],
  );
  return row ?? { enquiries: 0, applications: 0, leads: 0, invoices: 0 };
});
