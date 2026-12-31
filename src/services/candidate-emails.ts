import "server-only";
import { assertNotArchived } from "@/lib/archive";
import { atsStages } from "@/config/ats";
import { hrEmailTemplates } from "@/config/hr-email-templates";
import { query, queryOne, transaction } from "@/lib/db";
import { canSendEmail, candidateEmail } from "@/lib/email";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { fillTemplate, firstName } from "@/lib/hr-email-templates";
import { assertCan } from "@/lib/permissions";
import { archivedSql } from "@/models/archive";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { DEPARTMENTS_TABLE, HR_EMAIL_TEMPLATES_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { listCandidateEmailLog, retryCandidateEmail, sendAndLogEmail } from "@/services/emails";
import { assertOfferReady, markSent } from "@/services/offers";
import { getBillingSender } from "@/services/site-settings";
import type { AdminActor } from "@/types/auth";
import type { CandidateDraft, CandidateRow, TemplateValues } from "@/types/hiring";
import type { EmailLog } from "@/types/models/email";
import { HR_EMAIL_TEMPLATE_KEYS, type CandidateEmailKey, type HrEmailTemplate, type HrEmailTemplateKey, type HrEmailTemplateRow } from "@/types/models/hiring";
import type { CandidateEmailLinks } from "@/types/services";
import type { CandidateEmailInput, EmailTemplateInput } from "@/types/validations";

const ENTITY = "job_application";

// --- Templates ---------------------------------------------------------------------

/** Every candidate template: HR's saved wording, or the built-in one. */
export async function listEmailTemplates(actor: AdminActor): Promise<HrEmailTemplate[]> {
  assertCan(actor, "applicants:view");
  const rows = await query<HrEmailTemplateRow>(
    `select t.key, t.subject, t.body, t.updated_at, u.name as updated_by_name
     from ${HR_EMAIL_TEMPLATES_TABLE} t left join ${USERS_TABLE} u on u.id = t.updated_by`,
  );
  const saved = new Map(rows.map((row) => [row.key, row]));
  return HR_EMAIL_TEMPLATE_KEYS.map((key) => {
    const row = saved.get(key);
    return row
      ? { key, subject: row.subject, body: row.body, customised: true, updatedAt: row.updated_at, updatedByName: row.updated_by_name }
      : { key, subject: hrEmailTemplates[key].subject, body: hrEmailTemplates[key].body, customised: false, updatedAt: null, updatedByName: null };
  });
}

/** One template's wording, saved or built in. Read by the server for every send, so it needs no permission. */
export async function readEmailTemplate(key: HrEmailTemplateKey): Promise<{ subject: string; body: string }> {
  const row = await queryOne<{ subject: string; body: string }>(`select subject, body from ${HR_EMAIL_TEMPLATES_TABLE} where key = $1`, [key]);
  return row ?? { subject: hrEmailTemplates[key].subject, body: hrEmailTemplates[key].body };
}

export async function saveEmailTemplate(actor: AdminActor, key: HrEmailTemplateKey, input: EmailTemplateInput): Promise<void> {
  assertCan(actor, "applicants:decide");
  await transaction(async (client) => {
    await query(
      `insert into ${HR_EMAIL_TEMPLATES_TABLE} (key, subject, body, updated_by) values ($1, $2, $3, $4)
       on conflict (key) do update set subject = excluded.subject, body = excluded.body, updated_by = excluded.updated_by, updated_at = now()`,
      [key, input.subject, input.body, actor.userId],
      client,
    );
    await logActivity(client, actor, { action: "update", entityType: "hr_email_template", entityId: key, summary: `Saved the “${hrEmailTemplates[key].label}” email` });
  });
}

/** Back to the built-in wording. */
export async function resetEmailTemplate(actor: AdminActor, key: HrEmailTemplateKey): Promise<void> {
  assertCan(actor, "applicants:decide");
  await transaction(async (client) => {
    await query(`delete from ${HR_EMAIL_TEMPLATES_TABLE} where key = $1`, [key], client);
    await logActivity(client, actor, { action: "update", entityType: "hr_email_template", entityId: key, summary: `Reset the “${hrEmailTemplates[key].label}” email to its built-in wording` });
  });
}

// --- Writing to a candidate ------------------------------------------------------------

export async function readCandidate(id: string): Promise<CandidateRow> {
  const row = await queryOne<CandidateRow>(
    `select a.id, a.name, a.email, a.phone, a.status, a.job_title, a.hiring_progress, ${archivedSql("a")} as archived, d.name as department_name
     from ${JOB_APPLICATIONS_TABLE} a
     left join ${JOB_OPENINGS_TABLE} j on j.id = a.job_id
     left join ${DEPARTMENTS_TABLE} d on d.id = j.department_id
     where a.id = $1`,
    [id],
  );
  if (!row) throw new NotFoundError();
  return row;
}

/** The placeholders every candidate email can use. Interview emails add the interview's own. */
export async function candidateValues(candidate: { name: string; job_title: string; department_name: string | null }, senderName: string): Promise<TemplateValues> {
  const sender = await getBillingSender();
  return {
    first_name: firstName(candidate.name),
    candidate_name: candidate.name,
    job_title: candidate.job_title,
    department: candidate.department_name,
    company: sender.name,
    sender_name: senderName,
  };
}

/** Who a template may be sent to and by whom: rejections, offers and welcomes are decisions, and each goes only to someone it is true for. */
function assertCanSend(actor: AdminActor, key: CandidateEmailKey | undefined, candidate: CandidateRow): void {
  assertCan(actor, key === "rejection" || key === "offer" || key === "welcome" ? "applicants:decide" : "applicants:edit");
  assertNotArchived(candidate);
  if (key === "rejection" && candidate.status !== "rejected") {
    throw new ConflictError(`Reject ${candidate.name} first; a rejection email only goes to someone who has been turned down.`);
  }
  if (key === "offer" && candidate.status !== "selected") throw new ConflictError(`Select ${candidate.name} first; offers go to selected candidates.`);
  if (key === "welcome" && candidate.hiring_progress !== "hired") throw new ConflictError(`Mark ${candidate.name} as hired first; the welcome goes to someone who has joined.`);
  if ((key === "waitlist" || key === "talent_pool" || key === "withdrawn") && candidate.status !== key) {
    throw new ConflictError(`This email is for someone in ${atsStages[key].label}, and ${candidate.name} isn’t there.`);
  }
}

/** A template filled in for one candidate, ready to read and change before it is sent. */
export async function draftCandidateEmail(actor: AdminActor, applicationId: string, key: CandidateEmailKey): Promise<CandidateDraft> {
  const candidate = await readCandidate(applicationId);
  assertCanSend(actor, key, candidate);
  if (key === "offer") await assertOfferReady(applicationId, candidate.name);
  const [template, values] = await Promise.all([readEmailTemplate(key), candidateValues(candidate, actor.name)]);
  return { to: candidate.email, name: candidate.name, subject: fillTemplate(template.subject, values), message: fillTemplate(template.body, values) };
}

/**
 * Sends an email to a candidate exactly as HR left it, in the branded layout, and logs it against the application.
 * A rejection is remembered on the application (the Rejected workspace shows whether it went); an offer needs
 * an approved one behind it, and is marked as sent. A failed send stays in the history with a retry.
 */
export async function sendCandidateEmail(actor: AdminActor, applicationId: string, input: CandidateEmailInput): Promise<boolean> {
  if (!canSendEmail()) throw new ConflictError("Email isn’t set up yet. Add RESEND_API_KEY and EMAIL_FROM to the environment.");
  const candidate = await readCandidate(applicationId);
  assertCanSend(actor, input.template, candidate);
  if (input.template === "offer") await assertOfferReady(applicationId, candidate.name);
  const sender = await getBillingSender();
  const result = await sendAndLogEmail(
    actor,
    "candidate",
    candidateEmail(candidate.email, input.subject, input.message, sender),
    { applicationId },
    input.template ?? null,
  );
  await transaction(async (client) => {
    if (input.template === "rejection" && result.id) {
      await query(`update ${JOB_APPLICATIONS_TABLE} set rejection_email_id = $2 where id = $1`, [applicationId, result.id], client);
    }
    if (input.template === "offer" && result.sent) await markSent(client, actor, applicationId);
    await logActivity(client, actor, {
      action: "send",
      entityType: ENTITY,
      entityId: applicationId,
      summary: `${result.sent ? "Emailed" : "Tried to email"} ${candidate.name}: “${input.subject}”`,
      metadata: { template: input.template ?? null, sent: result.sent },
    });
  });
  return result.sent;
}

/** A candidate's emails, newest first. */
export async function listApplicantEmails(actor: AdminActor, applicationId: string): Promise<EmailLog[]> {
  assertCan(actor, "applicants:view");
  return listCandidateEmailLog({ applicationId });
}

export const retryApplicantEmail = (actor: AdminActor, emailId: string) => retryCandidateEmail(actor, emailId);

/**
 * After someone applies: the "application received" email, in HR's wording, logged against the application. Does
 * nothing without email set up and never throws, so an application is never lost to an email problem.
 */
export async function sendApplicationReceived(applicationId: string): Promise<void> {
  if (!canSendEmail()) return;
  try {
    const candidate = await readCandidate(applicationId);
    const [template, sender] = await Promise.all([readEmailTemplate("application_received"), getBillingSender()]);
    const values = await candidateValues(candidate, sender.name);
    await sendAndLogEmail(
      null,
      "candidate",
      candidateEmail(candidate.email, fillTemplate(template.subject, values), fillTemplate(template.body, values), sender),
      { applicationId },
      "application_received",
    );
  } catch (error) {
    console.error("[careers] application received email failed", error);
  }
}

/** Fills and sends an interview email. HR's own wording is filled too: a Cal.com link isn't known until it is booked. */
export async function sendTemplateEmail(
  actor: AdminActor | null,
  key: HrEmailTemplateKey,
  to: string,
  values: TemplateValues,
  links: { applicationId: string; interviewId: string },
  buttons: CandidateEmailLinks,
  wording?: { subject: string; body: string },
): Promise<{ sent: boolean; id: string | null; error: string | null }> {
  const [template, sender] = await Promise.all([wording ? Promise.resolve(wording) : readEmailTemplate(key), getBillingSender()]);
  const email = candidateEmail(to, fillTemplate(template.subject, values), fillTemplate(template.body, values), sender, buttons);
  return sendAndLogEmail(actor, key === "interview_reminder" ? "interview_reminder" : "interview", email, links, key);
}
