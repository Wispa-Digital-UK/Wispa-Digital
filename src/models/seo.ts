import { readSchemaData } from "@/lib/json-ld";
import type {
  NotFoundEntry,
  NotFoundRow,
  Redirect,
  RedirectRow,
  RedirectTarget,
  SeoSchema,
  SeoSchemaRow,
} from "@/types/models/seo";

export const REDIRECTS_TABLE = "seo_redirects";
export const SCHEMAS_TABLE = "seo_schemas";
export const NOT_FOUND_TABLE = "seo_not_found";

export const toRedirect = (row: RedirectRow): Redirect => ({
  id: row.id,
  sourcePath: row.source_path,
  destination: row.destination,
  statusCode: row.status_code,
  isEnabled: row.is_enabled,
  hits: row.hits,
  lastHitAt: row.last_hit_at,
  note: row.note ?? "",
  createdAt: row.created_at,
});

export const toRedirectTarget = (row: Pick<RedirectRow, "id" | "destination" | "status_code">): RedirectTarget => ({
  id: row.id,
  destination: row.destination,
  statusCode: row.status_code,
});

export const toNotFoundEntry = (row: NotFoundRow): NotFoundEntry => ({
  path: row.path,
  hits: row.hits,
  lastReferrer: row.last_referrer,
  firstSeen: row.first_seen,
  lastSeen: row.last_seen,
});

export const toSeoSchema = (row: SeoSchemaRow): SeoSchema => ({
  ...readSchemaData(row.type, row.data),
  id: row.id,
  name: row.name,
  target: row.target,
  isEnabled: row.is_enabled,
  sortOrder: row.sort_order,
  updatedAt: row.updated_at,
});
