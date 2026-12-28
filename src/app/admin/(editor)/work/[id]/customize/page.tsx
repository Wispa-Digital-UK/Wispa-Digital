import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudyEditor } from "@/components/page-builder/editor/CaseStudyEditor";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { getCaseStudy } from "@/services/case-studies";
import { listEditorLinks } from "@/services/editor-links";

export const metadata: Metadata = { title: "Customize · Case study" };

export default async function CustomizeCaseStudyPage({ params }: PageProps<"/admin/work/[id]/customize">) {
  const actor = await requirePermission("content:edit");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [item, links] = await Promise.all([getCaseStudy(actor, id), listEditorLinks(actor)]);
  if (!item) notFound();

  // Keyed by case study so switching starts a fresh editor (history, selection) instead of reusing one.
  return <CaseStudyEditor key={item.id} item={item} links={links} />;
}
