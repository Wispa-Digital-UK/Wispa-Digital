import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { OTHER_AUTHOR } from "@/config/options";
import { query, queryOne, transaction } from "@/lib/db";
import { postPath } from "@/lib/blog";
import { NotFoundError, rethrowUnique } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { readingMinutes } from "@/lib/rich-text";
import { BLOG_POSTS_TABLE, TEAM_MEMBERS_TABLE, toBlogPost } from "@/models/content";
import { logActivity } from "@/services/activity-log";
import { recordMove } from "@/services/seo-redirects";
import { deleteItem, jsonb, nextSortOrder } from "@/services/shared";
import type { AdminActor } from "@/types/auth";
import type { Queryable, SlugRow } from "@/types/db";
import type { BlogPost, BlogPostRow } from "@/types/models/content";
import type { PublishedPostsQuery, SavedPost } from "@/types/services";
import type { BlogPostInput } from "@/types/validations";

const ENTITY = "blog_post";
const SLUG_TAKEN = "Another post already uses this slug.";

const selectWithAuthor = `
  select p.*, a.name as author_name, a.role as author_role, a.photo as author_photo
  from ${BLOG_POSTS_TABLE} p
  left join ${TEAM_MEMBERS_TABLE} a on a.id = p.author_id`;

// --- Public (cached) -----------------------------------------------------------
// Scheduled posts go live when published_at passes, so these entries refresh every
// five minutes as well as on save. Not the shorter "minutes" profile: a cache that
// revalidates in under five minutes is left out of prerenders, which blocks the post
// page's metadata.
const PUBLIC_POSTS_LIFE = { stale: 300, revalidate: 300, expire: 3600 };

export async function listPublishedPosts(options: PublishedPostsQuery = {}): Promise<BlogPost[]> {
  "use cache";
  cacheTag(cacheTags.posts);
  cacheLife(PUBLIC_POSTS_LIFE);
  const params: unknown[] = [];
  let tagFilter = "";
  if (options.tag) {
    params.push(options.tag);
    tagFilter = `and $${params.length} = any(p.tags)`;
  }
  const limit = options.limit ? `limit ${Math.min(Math.max(options.limit, 1), 100)}` : "";
  try {
    const rows = await query<BlogPostRow>(
      `${selectWithAuthor}
       where p.status = 'published' and p.published_at <= now() ${tagFilter}
       order by p.published_at desc ${limit}`,
      params,
    );
    return rows.map(toBlogPost);
  } catch (error) {
    // The blog renders empty rather than failing the build or the page.
    console.error("[blog] could not load published posts", error);
    return [];
  }
}

export async function getPublishedPost(slug: string): Promise<BlogPost | null> {
  "use cache";
  cacheTag(cacheTags.posts, cacheTags.item("posts", slug));
  cacheLife(PUBLIC_POSTS_LIFE);
  try {
    const row = await queryOne<BlogPostRow>(
      `${selectWithAuthor} where p.slug = $1 and p.status = 'published' and p.published_at <= now()`,
      [slug],
    );
    return row ? toBlogPost(row) : null;
  } catch (error) {
    console.error(`[blog] could not load post "${slug}"`, error);
    return null;
  }
}

// --- Admin ---------------------------------------------------------------------

export async function listPosts(_actor: AdminActor): Promise<BlogPost[]> {
  const rows = await query<BlogPostRow>(
    `${selectWithAuthor} order by coalesce(p.published_at, p.updated_at) desc`,
  );
  return rows.map(toBlogPost);
}

export async function getPost(_actor: AdminActor, id: string): Promise<BlogPost | null> {
  const row = await queryOne<BlogPostRow>(`${selectWithAuthor} where p.id = $1`, [id]);
  return row ? toBlogPost(row) : null;
}

/** Publishing without a date means "now". */
function publishedAt(input: BlogPostInput): Date | null {
  if (input.status === "draft") return input.publishedAt;
  return input.publishedAt ?? new Date();
}

/**
 * The post's author id. "Other" reuses a team member with the typed name, or adds one as a
 * hidden guest author (kept off the About page) so the name is in the list for the next post.
 */
async function resolveAuthorId(client: Queryable, actor: AdminActor, input: BlogPostInput): Promise<string | null> {
  if (input.authorId !== OTHER_AUTHOR) return input.authorId;
  const name = input.authorName ?? "";
  const existing = await queryOne<{ id: string }>(
    `select id from ${TEAM_MEMBERS_TABLE} where lower(name) = lower($1) order by created_at limit 1`,
    [name],
    client,
  );
  if (existing) return existing.id;
  const row = await queryOne<{ id: string }>(
    `insert into ${TEAM_MEMBERS_TABLE} (name, role, is_published, sort_order) values ($1, 'Guest author', false, $2) returning id`,
    [name, await nextSortOrder(client, TEAM_MEMBERS_TABLE)],
    client,
  );
  if (!row) throw new Error("Insert returned no row");
  await logActivity(client, actor, { action: "create", entityType: "team_member", entityId: row.id, summary: `Added guest author “${name}”` });
  return row.id;
}

function values(input: BlogPostInput, authorId: string | null): unknown[] {
  return [
    input.slug,
    input.title,
    input.excerpt,
    jsonb(input.cover),
    jsonb(input.body),
    authorId,
    input.tags,
    input.status,
    publishedAt(input),
    readingMinutes(input.body),
    input.seoTitle,
    input.seoDescription,
  ];
}

function summaryFor(verb: string, row: BlogPostRow): string {
  const scheduled = row.status === "published" && row.published_at && row.published_at > new Date();
  return `${verb} post “${row.title}”${scheduled ? " (scheduled)" : ""}`;
}

export async function createPost(actor: AdminActor, input: BlogPostInput): Promise<BlogPost> {
  assertCan(actor, "content:create");
  try {
    return await transaction(async (client) => {
      const row = await queryOne<BlogPostRow>(
        `insert into ${BLOG_POSTS_TABLE}
           (slug, title, excerpt, cover, body, author_id, tags, status, published_at, reading_minutes, seo_title, seo_description)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning *`,
        values(input, await resolveAuthorId(client, actor, input)),
        client,
      );
      if (!row) throw new Error("Insert returned no row");
      await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, summary: summaryFor("Created", row) });
      return toBlogPost(row);
    });
  } catch (error) {
    rethrowUnique(error, "slug", SLUG_TAKEN);
  }
}

export async function updatePost(
  actor: AdminActor,
  id: string,
  input: BlogPostInput,
): Promise<SavedPost> {
  assertCan(actor, "content:edit");
  try {
    return await transaction(async (client) => {
      const previous = await queryOne<SlugRow & { live: boolean }>(
        `select slug, (status = 'published' and published_at <= now()) as live from ${BLOG_POSTS_TABLE} where id = $1 for update`,
        [id],
        client,
      );
      if (!previous) throw new NotFoundError();
      const row = await queryOne<BlogPostRow>(
        `update ${BLOG_POSTS_TABLE} set
           slug = $1, title = $2, excerpt = $3, cover = $4, body = $5, author_id = $6, tags = $7,
           status = $8, published_at = $9, reading_minutes = $10, seo_title = $11, seo_description = $12
         where id = $13 returning *`,
        [...values(input, await resolveAuthorId(client, actor, input)), id],
        client,
      );
      if (!row) throw new NotFoundError();
      // A live post that changes address keeps its old links and search ranking through a redirect.
      if (previous.live && previous.slug !== row.slug) await recordMove(client, actor, postPath(previous.slug), postPath(row.slug));
      await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: summaryFor("Updated", row) });
      return { post: toBlogPost(row), previousSlug: previous.slug };
    });
  } catch (error) {
    rethrowUnique(error, "slug", SLUG_TAKEN);
  }
}

export const deletePost = (actor: AdminActor, id: string) =>
  deleteItem(actor, id, { table: BLOG_POSTS_TABLE, entityType: ENTITY, labelColumn: "title", hasSlug: true });
