import "server-only";
import { postPath } from "@/lib/blog";
import { query } from "@/lib/db";
import { pageKeys, pageTemplate } from "@/lib/page-builder";
import { candidatePrivacyPath, jobPath } from "@/lib/content-paths";
import { BLOG_POSTS_TABLE, JOB_OPENINGS_TABLE, PUBLIC_JOB_SQL } from "@/models/content";

/** Every address a page answers right now, for checking redirects and internal links. Not cached: admin only. */
export async function listPublicPaths(): Promise<Set<string>> {
  const [posts, jobs] = await Promise.all([
    query<{ slug: string }>(`select slug from ${BLOG_POSTS_TABLE} where status = 'published' and published_at <= now()`),
    query<{ slug: string }>(`select j.slug from ${JOB_OPENINGS_TABLE} j where ${PUBLIC_JOB_SQL}`),
  ]);
  return new Set([
    ...pageKeys.map((key) => pageTemplate(key).path),
    "/careers/apply",
    candidatePrivacyPath,
    ...posts.map((post) => postPath(post.slug)),
    ...jobs.map((job) => jobPath(job.slug)),
  ]);
}
