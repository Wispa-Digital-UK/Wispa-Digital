import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageEditor } from "@/components/page-builder/editor/PageEditor";
import { isPageKey, pageKeys, pageTemplate } from "@/lib/page-builder";
import { requirePermission } from "@/lib/session";
import { getPageDocumentForEdit } from "@/services/page-builder";

export async function generateMetadata({ params }: PageProps<"/admin/pages/[key]">): Promise<Metadata> {
  const { key } = await params;
  return { title: isPageKey(key) ? `Customize · ${pageTemplate(key).title}` : "Customize" };
}

const pages = pageKeys.map((key) => ({ key, title: pageTemplate(key).title, path: pageTemplate(key).path }));

export default async function CustomizePage({ params }: PageProps<"/admin/pages/[key]">) {
  const actor = await requirePermission("content:write");
  const { key } = await params;
  if (!isPageKey(key)) notFound();
  const document = await getPageDocumentForEdit(actor, key);

  // Keyed by page so switching pages starts a fresh editor (history, selection) instead of reusing one.
  return <PageEditor key={key} pageKey={key} initial={document} pages={pages} />;
}
