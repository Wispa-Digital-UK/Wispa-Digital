import { sameClient } from "@/lib/case-pages";
import { caseStudyPath } from "@/lib/content-paths";
import type { EditorLink, EditorLinkGroup, OpenTarget } from "@/types/editor";

/**
 * The customizer of whatever was double-clicked in the preview: the page or case study at its address. A case study
 * card also finds its client's case study by name, since its link goes elsewhere until that one is published.
 */
export function findEditorLink(groups: EditorLinkGroup[], { path, client }: OpenTarget): EditorLink | undefined {
  const links = groups.flatMap((group) => group.links);
  const atPath = links.find((link) => link.path === path);
  if (client === undefined) return atPath;
  const cases = links.filter((link) => link.path.startsWith(caseStudyPath("")));
  return cases.find((link) => link === atPath) ?? cases.find((link) => sameClient(link.title, client));
}
