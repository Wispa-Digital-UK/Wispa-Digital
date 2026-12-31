import "server-only";
import { PREVIEW_CVS } from "@/config/scoring";
import { CV_READERS } from "@/config/screening";
import { todayIn } from "@/lib/dates";
import { query } from "@/lib/db";
import { ConflictError } from "@/lib/errors";
import { inParallel } from "@/lib/parallel";
import { assertCan } from "@/lib/permissions";
import { setupProblems } from "@/lib/scoring-setup";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { CORRECTIONS_SQL } from "@/services/cv-results";
import { checkCv } from "@/services/cv-screening";
import type { AdminActor } from "@/types/auth";
import type { ScoringSetup } from "@/types/models/scoring";
import type { ScoringPreview } from "@/types/scoring";
import type { ClaimedTaskRow } from "@/types/screening";

/**
 * What a setup would suggest for the job's CVs, before anyone approves it. The CVs are read and scored exactly as the
 * worker does, but only counted: nothing is saved, queued or sent.
 */
export async function previewScoring(actor: AdminActor, jobId: string, setup: ScoringSetup): Promise<ScoringPreview> {
  assertCan(actor, "jobs:edit");
  assertCan(actor, "applicants:view");
  const [problem] = setupProblems(setup);
  if (problem) throw new ConflictError(`This setup isn’t complete yet. ${problem.message}`);
  const rows = await query<ClaimedTaskRow & { total: number }>(
    `select a.id as application_id, ${CORRECTIONS_SQL} as corrections, a.name, a.email, a.phone, a.cover_letter, a.portfolio_url, a.screening_answers, a.cv_path,
       count(*) over ()::int as total
     from ${JOB_APPLICATIONS_TABLE} a where a.job_id = $1 and a.screening_allowed and a.joined_to is null
     order by a.created_at desc limit ${PREVIEW_CVS}`,
    [jobId],
  );
  const today = todayIn();
  const preview: ScoringPreview = { counts: { accept: 0, waitlist: 0, over_experienced: 0, reject: 0, check: 0 }, checked: 0, unread: 0, total: rows[0]?.total ?? 0 };
  for (const outcome of await inParallel(rows, CV_READERS, (row) => checkCv({ ...row, setup }, today))) {
    if (outcome.kind !== "scored") preview.unread += 1;
    else {
      preview.checked += 1;
      preview.counts[outcome.scored.suggestion] += 1;
    }
  }
  return preview;
}
