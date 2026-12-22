import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { query, queryOne, transaction } from "@/lib/db";
import { NotFoundError, rethrowUnique } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { CASE_STUDIES_TABLE, toCaseStudy } from "@/models/content";
import { logActivity } from "@/services/activity-log";
import { deleteItem, jsonb, moveItem, nextSortOrder, setFlag } from "@/services/shared";
import type { AdminActor } from "@/types/auth";
import type { SlugRow } from "@/types/db";
import type { CaseStudy, CaseStudyRow } from "@/types/models/content";
import type { EntityOption, PublishedCaseStudiesQuery, SavedCaseStudy } from "@/types/services";
import type { CaseStudyInput } from "@/types/validations";

const ENTITY = "case_study";
const SLUG_TAKEN = "Another case study already uses this slug.";

// --- Public (cached) -----------------------------------------------------------

export async function listPublishedCaseStudies(options: PublishedCaseStudiesQuery = {}): Promise<CaseStudy[]> {
  "use cache";
  cacheTag(cacheTags.caseStudies);
  cacheLife("max");
  const rows = await query<CaseStudyRow>(
    `select * from ${CASE_STUDIES_TABLE}
     where is_published ${options.featuredOnly ? "and is_featured" : ""}
     order by sort_order, title`,
  );
  return rows.map(toCaseStudy);
}

export async function getPublishedCaseStudy(slug: string): Promise<CaseStudy | null> {
  "use cache";
  cacheTag(cacheTags.caseStudies, cacheTags.item("caseStudies", slug));
  cacheLife("max");
  const row = await queryOne<CaseStudyRow>(`select * from ${CASE_STUDIES_TABLE} where slug = $1 and is_published`, [slug]);
  return row ? toCaseStudy(row) : null;
}

// --- Admin ---------------------------------------------------------------------

export async function listCaseStudies(_actor: AdminActor): Promise<CaseStudy[]> {
  const rows = await query<CaseStudyRow>(`select * from ${CASE_STUDIES_TABLE} order by sort_order, title`);
  return rows.map(toCaseStudy);
}

export async function listCaseStudyOptions(_actor: AdminActor): Promise<EntityOption[]> {
  const rows = await query<{ id: string; title: string; client_name: string }>(
    `select id, title, client_name from ${CASE_STUDIES_TABLE} order by client_name, title`,
  );
  return rows.map((row) => ({ id: row.id, label: `${row.client_name}: ${row.title}` }));
}

export async function getCaseStudy(_actor: AdminActor, id: string): Promise<CaseStudy | null> {
  const row = await queryOne<CaseStudyRow>(`select * from ${CASE_STUDIES_TABLE} where id = $1`, [id]);
  return row ? toCaseStudy(row) : null;
}

function values(input: CaseStudyInput): unknown[] {
  return [
    input.slug,
    input.title,
    input.clientName,
    input.summary,
    input.engagement,
    input.art,
    input.scope,
    jsonb(input.cover),
    jsonb(input.challenge),
    jsonb(input.solution),
    jsonb(input.results),
    jsonb(input.metrics),
    jsonb(input.gallery),
    input.tags,
    input.year,
    input.projectUrl,
    input.isFeatured,
    input.isPublished,
    input.seoTitle,
    input.seoDescription,
    jsonb(input.heroVideo),
    input.heroFigure,
    input.heroCaption,
    input.ctaLabel,
    jsonb(input.facts),
    jsonb(input.sections),
  ];
}

export async function createCaseStudy(actor: AdminActor, input: CaseStudyInput): Promise<CaseStudy> {
  assertCan(actor, "content:create");
  try {
    return await transaction(async (client) => {
      const sortOrder = await nextSortOrder(client, CASE_STUDIES_TABLE);
      const row = await queryOne<CaseStudyRow>(
        `insert into ${CASE_STUDIES_TABLE}
           (slug, title, client_name, summary, engagement, art, scope, cover, challenge, solution, results, metrics,
            gallery, tags, year, project_url, is_featured, is_published, seo_title, seo_description,
            hero_video, hero_figure, hero_caption, cta_label, facts, sections, sort_order)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
                 $21, $22, $23, $24, $25, $26, $27) returning *`,
        [...values(input), sortOrder],
        client,
      );
      if (!row) throw new Error("Insert returned no row");
      await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, summary: `Created case study “${row.title}”` });
      return toCaseStudy(row);
    });
  } catch (error) {
    rethrowUnique(error, "slug", SLUG_TAKEN);
  }
}

export async function updateCaseStudy(
  actor: AdminActor,
  id: string,
  input: CaseStudyInput,
): Promise<SavedCaseStudy> {
  assertCan(actor, "content:edit");
  try {
    return await transaction(async (client) => {
      const previous = await queryOne<SlugRow>(`select slug from ${CASE_STUDIES_TABLE} where id = $1 for update`, [id], client);
      if (!previous) throw new NotFoundError();
      const row = await queryOne<CaseStudyRow>(
        `update ${CASE_STUDIES_TABLE} set
           slug = $1, title = $2, client_name = $3, summary = $4, engagement = $5, art = $6, scope = $7, cover = $8,
           challenge = $9, solution = $10, results = $11, metrics = $12, gallery = $13, tags = $14, year = $15,
           project_url = $16, is_featured = $17, is_published = $18, seo_title = $19, seo_description = $20,
           hero_video = $21, hero_figure = $22, hero_caption = $23, cta_label = $24, facts = $25, sections = $26
         where id = $27 returning *`,
        [...values(input), id],
        client,
      );
      if (!row) throw new NotFoundError();
      await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Updated case study “${row.title}”` });
      return { caseStudy: toCaseStudy(row), previousSlug: previous.slug };
    });
  } catch (error) {
    rethrowUnique(error, "slug", SLUG_TAKEN);
  }
}

const tableOptions = { table: CASE_STUDIES_TABLE, entityType: ENTITY, labelColumn: "title" } as const;

export const deleteCaseStudy = (actor: AdminActor, id: string) => deleteItem(actor, id, { ...tableOptions, hasSlug: true });
export const moveCaseStudy = (actor: AdminActor, id: string, position: number) => moveItem(actor, id, position, tableOptions);
export const setCaseStudyPublished = (actor: AdminActor, id: string, value: boolean) =>
  setFlag(actor, id, value, { ...tableOptions, column: "is_published" });
export const setCaseStudyFeatured = (actor: AdminActor, id: string, value: boolean) =>
  setFlag(actor, id, value, { ...tableOptions, column: "is_featured" });
