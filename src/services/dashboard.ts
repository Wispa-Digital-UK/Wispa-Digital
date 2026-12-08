import "server-only";
import { queryOne } from "@/lib/db";
import type { AdminActor } from "@/types/auth";

export interface DashboardCounts {
  newEnquiries: number;
  newApplications: number;
  publishedPosts: number;
  scheduledPosts: number;
  draftPosts: number;
  publishedCaseStudies: number;
  publishedServices: number;
  openJobs: number;
  mediaFiles: number;
}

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
