import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageEditor } from "@/components/page-builder/editor/PageEditor";
import { isPageKey, pageTemplate } from "@/lib/page-builder";
import { requirePermission } from "@/lib/session";
import { listEditorLinks } from "@/services/editor-links";
import { getPageDocumentForEdit } from "@/services/page-builder";

export async function generateMetadata({ params }: PageProps<"/admin/pages/[key]">): Promise<Metadata> {
  const { key } = await params;
  return { title: isPageKey(key) ? `Customize · ${pageTemplate(key).title}` : "Customize" };
}

export default async function CustomizePage({ params }: PageProps<"/admin/pages/[key]">) {
  const actor = await requirePermission("content:edit");
  const { key } = await params;
  if (!isPageKey(key)) notFound();
  const [document, links] = await Promise.all([getPageDocumentForEdit(actor, key), listEditorLinks(actor)]);

  // Keyed by page so switching pages starts a fresh editor (history, selection) instead of reusing one.
  return <PageEditor key={key} pageKey={key} initial={document} links={links} />;
}
