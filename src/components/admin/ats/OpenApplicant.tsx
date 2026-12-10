import { ApplicantDrawer } from "@/components/admin/ats/ApplicantDrawer";
import { ApplicantPanel } from "@/components/admin/ats/ApplicantPanel";
import { getApplication, getApplicationCvUrl, listApplicationNotes } from "@/services/careers";
import type { OpenApplicantProps } from "@/types/admin";

/** The open applicant's drawer, or nothing when none is open or it no longer exists. */
export async function OpenApplicant({ actor, id, closeHref }: OpenApplicantProps) {
  const application = await getApplication(actor, id);
  if (!application) return null;
  const [notes, cvUrl] = await Promise.all([
    listApplicationNotes(actor, id),
    getApplicationCvUrl(actor, application).catch(() => null),
  ]);
  return (
    <ApplicantDrawer key={id} title="Applicant" closeHref={closeHref}>
      <ApplicantPanel
        application={application}
        notes={notes}
        cvUrl={cvUrl}
        actorId={actor.userId}
        canDeleteAnyNote={actor.role === "owner"}
        closeHref={closeHref}
      />
    </ApplicantDrawer>
  );
}
