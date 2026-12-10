import "server-only";
import { cacheTag } from "next/cache";
import { query, queryOne, transaction } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { TESTIMONIALS_TABLE, toTestimonial } from "@/models/content";
import { logActivity } from "@/services/activity-log";
import { deleteItem, jsonb, moveItem, nextSortOrder, setFlag } from "@/services/shared";
import type { AdminActor } from "@/types/auth";
import type { MoveDirection } from "@/types/common";
import type { Testimonial, TestimonialRow } from "@/types/models/content";
import type { PublishedTestimonialsQuery } from "@/types/services";
import type { TestimonialInput } from "@/types/validations";

const ENTITY = "testimonial";

export async function listPublishedTestimonials(options: PublishedTestimonialsQuery = {}): Promise<Testimonial[]> {
  "use cache";
  cacheTag(cacheTags.testimonials);
  const params = options.caseStudyId ? [options.caseStudyId] : [];
  const rows = await query<TestimonialRow>(
    `select * from ${TESTIMONIALS_TABLE}
     where is_published ${options.caseStudyId ? "and case_study_id = $1" : ""}
     order by sort_order, author_name`,
    params,
  );
  return rows.map(toTestimonial);
}

export async function listTestimonials(_actor: AdminActor): Promise<Testimonial[]> {
  const rows = await query<TestimonialRow>(`select * from ${TESTIMONIALS_TABLE} order by sort_order, author_name`);
  return rows.map(toTestimonial);
}

export async function getTestimonial(_actor: AdminActor, id: string): Promise<Testimonial | null> {
  const row = await queryOne<TestimonialRow>(`select * from ${TESTIMONIALS_TABLE} where id = $1`, [id]);
  return row ? toTestimonial(row) : null;
}

const values = (input: TestimonialInput) => [
  input.quote,
  input.authorName,
  input.authorRole,
  input.company,
  jsonb(input.avatar),
  input.caseStudyId,
  input.isPublished,
];

export async function createTestimonial(actor: AdminActor, input: TestimonialInput): Promise<Testimonial> {
  assertCan(actor, "content:write");
  return transaction(async (client) => {
    const sortOrder = await nextSortOrder(client, TESTIMONIALS_TABLE);
    const row = await queryOne<TestimonialRow>(
      `insert into ${TESTIMONIALS_TABLE} (quote, author_name, author_role, company, avatar, case_study_id, is_published, sort_order)
       values ($1, $2, $3, $4, $5, $6, $7, $8) returning *`,
      [...values(input), sortOrder],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, summary: `Added testimonial from “${row.author_name}”` });
    return toTestimonial(row);
  });
}

export async function updateTestimonial(actor: AdminActor, id: string, input: TestimonialInput): Promise<Testimonial> {
  assertCan(actor, "content:write");
  return transaction(async (client) => {
    const row = await queryOne<TestimonialRow>(
      `update ${TESTIMONIALS_TABLE} set quote = $1, author_name = $2, author_role = $3, company = $4, avatar = $5,
         case_study_id = $6, is_published = $7
       where id = $8 returning *`,
      [...values(input), id],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Updated testimonial from “${row.author_name}”` });
    return toTestimonial(row);
  });
}

const tableOptions = { table: TESTIMONIALS_TABLE, entityType: ENTITY, labelColumn: "author_name" } as const;

export const deleteTestimonial = (actor: AdminActor, id: string) => deleteItem(actor, id, { ...tableOptions, hasSlug: false });
export const moveTestimonial = (actor: AdminActor, id: string, direction: MoveDirection) => moveItem(actor, id, direction, tableOptions);
export const setTestimonialPublished = (actor: AdminActor, id: string, value: boolean) =>
  setFlag(actor, id, value, { ...tableOptions, column: "is_published" });
