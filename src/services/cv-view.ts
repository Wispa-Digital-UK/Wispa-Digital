import "server-only";
import { readCv } from "@/lib/cv-text";
import { assertCan } from "@/lib/permissions";
import { downloadObject, privateBucket, signedViewUrl } from "@/lib/storage";
import type { AdminActor } from "@/types/auth";
import type { CvView } from "@/types/hiring";
import type { Application } from "@/types/models/inbox";

/** Long enough to read a CV and open it in a tab of its own. */
const LINK_SECONDS = 600;

/** A CV to read in the portal: a PDF as it is, a Word file as its words, as browsers can't show one. */
export async function getCvView(actor: AdminActor, application: Pick<Application, "cvPath">): Promise<CvView | null> {
  assertCan(actor, "applicants:view");
  if (!application.cvPath) return null;
  if (/\.pdf$/i.test(application.cvPath)) return { kind: "pdf", url: await signedViewUrl(privateBucket(), application.cvPath, LINK_SECONDS) };
  const read = await readCv(await downloadObject(privateBucket(), application.cvPath));
  return read.ok ? { kind: "text", text: read.text } : { kind: "none" };
}
