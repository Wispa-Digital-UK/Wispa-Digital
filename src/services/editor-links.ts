import "server-only";
import { caseStudyEditorPath, caseStudyPath, pageEditorPath } from "@/lib/content-paths";
import { query } from "@/lib/db";
import { pageKeys, pageTemplate } from "@/lib/page-builder";
import { CASE_STUDIES_TABLE } from "@/models/content";
import type { AdminActor } from "@/types/auth";
import type { EditorLinkGroup } from "@/types/editor";
import type { CaseStudyRow } from "@/types/models/content";

/** Everything with a customizer, for the editor's switcher: the website's pages, then each case study by client. */
export async function listEditorLinks(_actor: AdminActor): Promise<EditorLinkGroup[]> {
  const cases = await query<Pick<CaseStudyRow, "id" | "slug" | "client_name">>(
    `select id, slug, client_name from ${CASE_STUDIES_TABLE} order by sort_order, title`,
  );
  return [
    { label: "Pages", links: pageKeys.map((key) => ({ href: pageEditorPath(key), title: pageTemplate(key).title, path: pageTemplate(key).path })) },
    { label: "Case studies", links: cases.map((row) => ({ href: caseStudyEditorPath(row.id), title: row.client_name, path: caseStudyPath(row.slug) })) },
  ].filter((group) => group.links.length);
}
