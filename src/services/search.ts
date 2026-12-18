import "server-only";
import { query } from "@/lib/db";
import { can } from "@/lib/permissions";
import { INVOICES_TABLE, PROPOSALS_TABLE } from "@/models/billing";
import { CLIENTS_TABLE, LEADS_TABLE } from "@/models/crm";
import { CONTACT_ENQUIRIES_TABLE, JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import type { AdminActor } from "@/types/auth";
import type { SearchResult, SearchSource } from "@/types/services";

/** Matches each kind of record shows. */
const PER_KIND = 4;

/**
 * Where the top bar's search looks. Each source is one query with the term as `$1`; it returns
 * `id`, `label` and `detail`, and is only run for roles with its permission.
 */
const sources: SearchSource[] = [
  {
    permission: "leads:view",
    group: "Leads",
    icon: "leads",
    sql: `select id, name as label, coalesce(company, email, '') as detail from ${LEADS_TABLE}
          where name ilike $1 or email ilike $1 or company ilike $1 order by updated_at desc`,
    href: (id) => `/admin/leads?open=${id}`,
  },
  {
    permission: "clients:view",
    group: "Clients",
    icon: "clients",
    sql: `select id, name as label, coalesce(company, email, '') as detail from ${CLIENTS_TABLE}
          where name ilike $1 or email ilike $1 or company ilike $1 order by created_at desc`,
    href: (id) => `/admin/clients/${id}`,
  },
  {
    permission: "proposals:view",
    group: "Proposals",
    icon: "proposals",
    sql: `select id, number || ' · ' || title as label, customer_name as detail from ${PROPOSALS_TABLE}
          where number ilike $1 or title ilike $1 or customer_name ilike $1 or customer_company ilike $1 order by created_at desc`,
    href: (id) => `/admin/proposals/${id}`,
  },
  {
    permission: "invoices:view",
    group: "Invoices",
    icon: "invoices",
    sql: `select id, number as label, coalesce(customer_company, customer_name) as detail from ${INVOICES_TABLE}
          where number ilike $1 or customer_name ilike $1 or customer_company ilike $1 order by issue_date desc, created_at desc`,
    href: (id) => `/admin/invoices/${id}`,
  },
  {
    permission: "enquiries:view",
    group: "Enquiries",
    icon: "enquiries",
    sql: `select id, name as label, email as detail from ${CONTACT_ENQUIRIES_TABLE}
          where reference ilike $1 or name ilike $1 or email ilike $1 or company ilike $1 order by created_at desc`,
    href: (id) => `/admin/enquiries/${id}`,
  },
  {
    permission: "careers:view",
    group: "Applicants",
    icon: "applications",
    sql: `select id, name as label, job_title as detail from ${JOB_APPLICATIONS_TABLE}
          where name ilike $1 or email ilike $1 order by created_at desc`,
    href: (id) => `/admin/applications?open=${id}`,
  },
  {
    permission: "content:view",
    group: "Blog posts",
    icon: "blog",
    sql: `select id, title as label, status as detail from blog_posts where title ilike $1 order by updated_at desc`,
    href: (id) => `/admin/blog/${id}`,
  },
  {
    permission: "content:view",
    group: "Case studies",
    icon: "work",
    sql: `select id, title as label, client_name as detail from case_studies where title ilike $1 or client_name ilike $1 order by sort_order`,
    href: (id) => `/admin/work/${id}`,
  },
  {
    permission: "careers:view",
    group: "Job openings",
    icon: "careers",
    sql: `select id, title as label, department as detail from job_openings where title ilike $1 order by sort_order`,
    href: (id) => `/admin/careers/${id}`,
  },
];

/** Records whose name matches the term, grouped by kind, for every kind the actor may open. One round trip. */
export async function searchRecords(actor: AdminActor, term: string): Promise<SearchResult[]> {
  const allowed = sources.filter((source) => can(actor, source.permission));
  if (allowed.length === 0) return [];
  const pattern = `%${term.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
  const sql = allowed
    .map((source, i) => `select ${i} as source, id::text, label, detail from (${source.sql} limit ${PER_KIND}) as s${i}`)
    .join(" union all ");
  const rows = await query<{ source: number; id: string; label: string; detail: string | null }>(sql, [pattern]);
  return rows.sort((a, b) => a.source - b.source).map((row) => {
    const source = allowed[row.source];
    return { label: row.label, detail: row.detail ?? "", href: source.href(row.id, row.label), group: source.group, icon: source.icon };
  });
}
