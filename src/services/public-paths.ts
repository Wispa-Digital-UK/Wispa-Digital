import "server-only";
import { postPath } from "@/lib/blog";
import { query } from "@/lib/db";
import { pageKeys, pageTemplate } from "@/lib/page-builder";
import { BLOG_POSTS_TABLE } from "@/models/content";

/** Every address a page answers right now, for checking redirects and internal links. Not cached: admin only. */
export async function listPublicPaths(): Promise<Set<string>> {
  const posts = await query<{ slug: string }>(`select slug from ${BLOG_POSTS_TABLE} where status = 'published' and published_at <= now()`);
  return new Set([...pageKeys.map((key) => pageTemplate(key).path), "/careers/apply", "/blog", ...posts.map((post) => postPath(post.slug))]);
}
