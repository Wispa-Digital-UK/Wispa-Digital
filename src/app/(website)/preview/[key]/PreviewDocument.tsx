import { notFound } from "next/navigation";
import { PreviewCanvas } from "@/components/page-builder/preview/PreviewCanvas";
import { isPageKey } from "@/lib/page-builder";
import { requireAdmin } from "@/lib/session";
import { getPageDocumentForEdit } from "@/services/page-builder";
import type { PreviewDocumentProps } from "@/types/editor";

/** Loads the saved page for the preview; from then on the editor sends every change. */
export async function PreviewDocument({ params }: PreviewDocumentProps) {
  const actor = await requireAdmin();
  const { key } = await params;
  if (!isPageKey(key)) notFound();
  return <PreviewCanvas initial={await getPageDocumentForEdit(actor, key)} />;
}
