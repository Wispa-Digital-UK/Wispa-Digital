import "server-only";
import { query } from "@/lib/db";
import { applicantsHref, jobEditHref } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { archivedSql } from "@/models/archive";
import { JOB_FROM } from "@/models/content";
import { CLIENTS_TABLE, LEADS_TABLE } from "@/models/crm";
import { CONTACT_ENQUIRIES_TABLE, JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { PROJECTS_TABLE } from "@/models/portal";
import type { AdminActor } from "@/types/auth";
import type { SearchResult, SearchSource } from "@/types/services";

/** Matches each kind of record shows. */
const PER_KIND = 5;

/**
 * Where the top bar's search looks, in the order the groups show. Each source is one query; `$1` is the term's words
 * as ILIKE patterns, and a record matches when every word is somewhere in what it's known by, in any order (so
 * "wispa digital project" finds the project called "Sudais project" for the client Wispa Digital). Each returns
 * `id`, `label` and `detail`, and only runs for roles with its permission.
 */
const sources: SearchSource[] = [
  {
    permission: "projects:view",
    group: "Projects",
    icon: "projects",
    sql: `select p.id, p.name as label, coalesce(c.company, c.name) as detail
          from ${PROJECTS_TABLE} p join ${CLIENTS_TABLE} c on c.id = p.client_id
          where concat_ws(' ', p.name, c.name, c.company, c.email) ilike all ($1) order by p.updated_at desc`,
    href: (id) => `/admin/projects/${id}`,
  },
  {
    permission: "clients:view",
    group: "Clients",
    icon: "clients",
    sql: `select id, name as label, coalesce(company, email, '') as detail from ${CLIENTS_TABLE}
          where concat_ws(' ', name, email, company) ilike all ($1) order by created_at desc`,
    href: (id) => `/admin/clients/${id}`,
  },
  {
    permission: "leads:view",
    group: "Leads",
    icon: "leads",
    sql: `select id, name as label, coalesce(company, email, '') as detail from ${LEADS_TABLE}
          where concat_ws(' ', name, email, company) ilike all ($1) order by updated_at desc`,
    href: (id) => `/admin/leads?open=${id}`,
  },
  {
    permission: "enquiries:view",
    group: "Enquiries",
    icon: "enquiries",
    sql: `select id, name as label, email as detail from ${CONTACT_ENQUIRIES_TABLE}
          where concat_ws(' ', reference, name, email, company) ilike all ($1) order by created_at desc`,
    href: (id) => `/admin/enquiries/${id}`,
  },
  {
    permission: "applicants:view",
    group: "Applicants",
    icon: "applications",
    sql: `select a.id, a.name as label, a.job_title || case when ${archivedSql("a")} then ' · Archived' else '' end as detail from ${JOB_APPLICATIONS_TABLE} a
          where concat_ws(' ', a.name, a.email, a.job_title) ilike all ($1) and a.joined_to is null order by ${archivedSql("a")}, a.created_at desc`,
    href: (id) => applicantsHref({ open: id }),
  },
  {
    permission: "content:view",
    group: "Blog posts",
    icon: "blog",
    sql: `select id, title as label, status as detail from blog_posts where title ilike all ($1) order by updated_at desc`,
    href: (id) => `/admin/blog/${id}`,
  },
  {
    permission: "content:view",
    group: "Case studies",
    icon: "work",
    sql: `select id, title as label, client_name as detail from case_studies where concat_ws(' ', title, client_name) ilike all ($1) order by sort_order`,
    href: (id) => `/admin/work/${id}`,
  },
  {
    permission: "jobs:view",
    group: "Job openings",
    icon: "careers",
    sql: `select j.id, j.title as label, d.name as detail from ${JOB_FROM} where j.title ilike all ($1) order by j.sort_order`,
    href: jobEditHref,
  },
];

/** The term's words (up to six) as ILIKE patterns, with %, _ and \\ matched literally. */
export function searchPatterns(term: string): string[] {
  return term
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6)
    .map((word) => `%${word.replace(/[\\%_]/g, (char) => `\\${char}`)}%`);
}

/** Records matching every word of the term, grouped by kind, for every kind the actor may open. One round trip. */
export async function searchRecords(actor: AdminActor, term: string): Promise<SearchResult[]> {
  const allowed = sources.filter((source) => can(actor, source.permission));
  const patterns = searchPatterns(term);
  if (allowed.length === 0 || patterns.length === 0) return [];
  const sql = allowed
    .map((source, i) => `select ${i} as source, id::text, label, detail from (${source.sql} limit ${PER_KIND}) as s${i}`)
    .join(" union all ");
  const rows = await query<{ source: number; id: string; label: string; detail: string | null }>(sql, [patterns]);
  return rows.sort((a, b) => a.source - b.source).map((row) => {
    const source = allowed[row.source];
    return { label: row.label, detail: row.detail ?? "", href: source.href(row.id, row.label), group: source.group, icon: source.icon };
  });
}
