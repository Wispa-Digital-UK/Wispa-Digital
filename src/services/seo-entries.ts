import "server-only";
import { postPath } from "@/lib/blog";
import { query, queryOne, transaction } from "@/lib/db";
import { NotFoundError, rethrowUnique } from "@/lib/errors";
import { isPageKey, pageKeys, pageTemplate, resolveDocument } from "@/lib/page-builder";
import { assertCan } from "@/lib/permissions";
import { BLOG_POSTS_TABLE } from "@/models/content";
import { logActivity } from "@/services/activity-log";
import { getPageDocumentForEdit, savePageDocument } from "@/services/page-builder";
import { readPageRows } from "@/services/seo";
import { recordMove } from "@/services/seo-redirects";
import type { AdminActor } from "@/types/auth";
import type { SeoEntry, SeoEntryResult } from "@/types/seo";
import type { SeoEntryInput } from "@/types/validations";

interface PostSeoRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  seo_title: string | null;
  seo_description: string | null;
  live: boolean;
}

/** Every page and post with its search title and description, for the bulk editor and the health check. */
export async function listSeoEntries(actor: AdminActor): Promise<SeoEntry[]> {
  assertCan(actor, "seo:manage");
  const [rows, posts] = await Promise.all([
    readPageRows(),
    query<PostSeoRow>(
      `select id, slug, title, excerpt, seo_title, seo_description, (status = 'published' and published_at <= now()) as live
       from ${BLOG_POSTS_TABLE} order by coalesce(published_at, created_at) desc`,
    ),
  ]);

  const pages = pageKeys.map((key): SeoEntry => {
    const template = pageTemplate(key);
    const { seo } = resolveDocument(key, rows.get(key)?.content);
    return {
      kind: "page",
      id: key,
      label: template.title,
      path: template.path,
      metaTitle: seo.metaTitle,
      metaDescription: seo.metaDescription,
      fallbackTitle: template.seo.metaTitle,
      fallbackDescription: template.seo.metaDescription,
      slug: null,
      usesTemplate: key !== "home",
      editHref: `/admin/pages/${key}`,
      draft: false,
    };
  });

  return [
    ...pages,
    ...posts.map(
      (post): SeoEntry => ({
        kind: "post",
        id: post.id,
        label: post.title,
        path: postPath(post.slug),
        metaTitle: post.seo_title ?? "",
        metaDescription: post.seo_description ?? "",
        fallbackTitle: post.title,
        fallbackDescription: post.excerpt,
        slug: post.slug,
        usesTemplate: true,
        editHref: `/admin/blog/${post.id}`,
        draft: !post.live,
      }),
    ),
  ];
}

/** Saves one row of the bulk editor. A live post whose slug changes gets a redirect from its old address. */
export async function updateSeoEntry(actor: AdminActor, input: SeoEntryInput): Promise<SeoEntryResult> {
  assertCan(actor, "seo:manage");

  if (input.kind === "page") {
    if (!isPageKey(input.id)) throw new NotFoundError();
    const document = await getPageDocumentForEdit(actor, input.id);
    await savePageDocument(actor, input.id, {
      ...document,
      seo: { ...document.seo, metaTitle: input.metaTitle, metaDescription: input.metaDescription },
    });
    return { kind: "page", key: input.id, moved: false };
  }

  try {
    return await transaction(async (client) => {
      const previous = await queryOne<Pick<PostSeoRow, "slug" | "live">>(
        `select slug, (status = 'published' and published_at <= now()) as live from ${BLOG_POSTS_TABLE} where id = $1 for update`,
        [input.id],
        client,
      );
      if (!previous) throw new NotFoundError();
      const row = await queryOne<Pick<PostSeoRow, "slug" | "title">>(
        `update ${BLOG_POSTS_TABLE} set seo_title = nullif($1, ''), seo_description = nullif($2, ''), slug = $3
         where id = $4 returning slug, title`,
        [input.metaTitle, input.metaDescription, input.slug, input.id],
        client,
      );
      if (!row) throw new NotFoundError();
      const moved = previous.live && previous.slug !== row.slug;
      if (moved) await recordMove(client, actor, postPath(previous.slug), postPath(row.slug));
      await logActivity(client, actor, { action: "update", entityType: "blog_post", entityId: input.id, summary: `Updated the search listing of “${row.title}”` });
      return { kind: "post", slugs: [previous.slug, row.slug], moved };
    });
  } catch (error) {
    rethrowUnique(error, "slug", "Another post already uses this slug.");
  }
}
