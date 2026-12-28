"use server";

import { runAction } from "@/lib/actions";
import { caseDocument, caseFieldPath, caseStudyFromCard, parseCaseDocument } from "@/lib/case-document";
import { caseStudyEditorPath, caseStudyPath } from "@/lib/content-paths";
import { ConflictError } from "@/lib/errors";
import { newSectionId } from "@/lib/page-builder";
import { textValue } from "@/lib/page-content";
import { revalidateEntity } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";
import { slugify } from "@/lib/utils";
import { parseId } from "@/lib/validations/actions";
import { createCaseStudy, updateCaseStudy } from "@/services/case-studies";
import { listEditorLinks } from "@/services/editor-links";
import type { ActionResult } from "@/types/actions";
import type { CaseDocument } from "@/types/case-editor";
import type { ContentValues } from "@/types/forms";

/** Saves a case study from its customizer. A published one is live on its next request. */
export async function saveCaseStudyAction(id: string, document: unknown): Promise<ActionResult<CaseDocument>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { caseStudy, previousSlug } = await updateCaseStudy(actor, parseId(id), parseCaseDocument(document)).catch((error: unknown) => {
      // The editor keys errors by section, e.g. a taken slug belongs to the settings panel.
      throw error instanceof ConflictError && error.field ? new ConflictError(error.message, caseFieldPath(error.field)) : error;
    });
    revalidateEntity("caseStudies", [caseStudy.slug, previousSlug]);
    return { ok: true, message: caseStudy.isPublished ? "Saved and published." : "Draft saved.", data: caseDocument(caseStudy) };
  });
}

/** Starts a draft case study from its card on the Case studies page, and returns its customizer's address. */
export async function createCaseStudyFromCardAction(card: ContentValues): Promise<ActionResult<string>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const taken = (await listEditorLinks(actor)).flatMap((group) => group.links).map((link) => ({ id: link.path.replace(caseStudyPath(""), "") }));
    const slug = newSectionId(slugify(textValue(card?.client)) || "case-study", taken);
    const caseStudy = await createCaseStudy(actor, caseStudyFromCard(card, slug));
    revalidateEntity("caseStudies", [caseStudy.slug]);
    return { ok: true, data: caseStudyEditorPath(caseStudy.id) };
  });
}
