import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { atsStages } from "@/config/ats";
import { CONFIRMATION_LINK_GRACE_HOURS, INTERVIEW_HOURS, recommendations, REMINDER_DAY_HOURS, REMINDER_HOUR_MINUTES } from "@/config/hiring";
import { DEFAULT_TIME_ZONE } from "@/config/time";
import { query, queryOne, transaction } from "@/lib/db";
import { formatWithZone, todayIn, zonedParts, zonedTimeToUtc } from "@/lib/dates";
import { canSendEmail } from "@/lib/email";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { roundProblem } from "@/lib/feedback";
import { interviewHref } from "@/lib/hiring-links";
import { workdaySlots, withBookings } from "@/lib/interview-slots";
import { addDays, COMING_UP_SQL, interviewResponseLink, interviewTemplateValues, interviewWindow, isComingUp, isVideo, weekStart } from "@/lib/interviews";
import { assertCan, can } from "@/lib/permissions";
import { archivedSql, listedSql } from "@/models/archive";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { EMAIL_LOG_TABLE } from "@/models/email";
import { DEPARTMENTS_TABLE, INTERVIEW_FEEDBACK_TABLE, INTERVIEW_PARTICIPANTS_TABLE, INTERVIEWS_TABLE, toInterview, toInterviewFeedback } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { MEETINGS_TABLE } from "@/models/projects";
import { ADMINS_TABLE, USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { bookCalInterview, cancelCalInterview, listCalInterviewTimes, moveCalInterview, releaseCalBookings } from "@/services/cal-interviews";
import { assertCanInterview, markInterviewing } from "@/services/applicants";
import { candidateValues, readCandidate, readEmailTemplate, sendTemplateEmail } from "@/services/candidate-emails";
import { listCandidateEmailLog } from "@/services/emails";
import { notify } from "@/services/notifications";
import { getBillingSender } from "@/services/site-settings";
import type { AdminActor } from "@/types/auth";
import type { CalInterviewBooking } from "@/types/calcom";
import type { Queryable } from "@/types/db";
import type { EmailLog } from "@/types/models/email";
import type { ApplicationStatus } from "@/types/models/inbox";
import type { SelectOption } from "@/types/common";
import type { AwaitingInterview, AwaitingInterviewRow, BookedTime, BulkInterviewPlan, InterviewCounts, InterviewEmailRow, InterviewPlan, InterviewSlot, InterviewWeek, LockedInterview, PublicInterview } from "@/types/hiring";
import type {
  ConfirmationStatus,
  DepartmentColor,
  HrEmailTemplateKey,
  Interview,
  InterviewConflict,
  InterviewFeedback,
  InterviewFeedbackRow,
  InterviewRow,
  InterviewStatus,
  InterviewView,
  MeetingProvider,
} from "@/types/models/hiring";
import type { ConflictCheckInput, FeedbackInput, InterviewFiltersInput, InterviewInput, InterviewSlotsInput, RescheduleInput } from "@/types/validations";

const ENTITY = "interview";

/** Still to happen: scheduled, or moved to a new time. */
const UPCOMING = `i.status in ('scheduled', 'rescheduled')`;

/** Every interview read: its candidate, job and department, its interviewers (and who has left feedback) and its newest email. */
const selectInterview = `
  select i.*, a.name as candidate_name, a.email as candidate_email, a.phone as candidate_phone, a.status as application_status, a.job_title,
    j.location as job_location, d.name as department_name, d.color as department_color,
    (select json_agg(json_build_object('id', u.id, 'name', u.name,
              'submitted', exists (select 1 from ${INTERVIEW_FEEDBACK_TABLE} f where f.interview_id = i.id and f.interviewer_id = u.id))
            order by u.name)
     from ${INTERVIEW_PARTICIPANTS_TABLE} p join ${USERS_TABLE} u on u.id = p.user_id where p.interview_id = i.id) as participants,
    (select count(*)::int from ${INTERVIEW_FEEDBACK_TABLE} f where f.interview_id = i.id) as feedback_count,
    le.status as last_email_status, le.id as last_email_id
  from ${INTERVIEWS_TABLE} i
  join ${JOB_APPLICATIONS_TABLE} a on a.id = i.application_id
  left join ${JOB_OPENINGS_TABLE} j on j.id = coalesce(i.job_id, a.job_id)
  left join ${DEPARTMENTS_TABLE} d on d.id = j.department_id
  left join lateral (
    select e.id, e.status from ${EMAIL_LOG_TABLE} e where e.interview_id = i.id order by e.created_at desc limit 1
  ) le on true`;

/** Anyone with Interviews access sees every interview; everyone else, the ones they interview on. */
const seesAll = (actor: AdminActor) => can(actor, "interviews:view");

const newToken = () => randomBytes(24).toString("base64url");

/** What each tab lists, on `i` (interviews). `me` is the parameter holding the viewer, for "my feedback is due". */
function viewWhere(view: InterviewView, me: string | null): string {
  const todayClause = `(i.starts_at at time zone '${DEFAULT_TIME_ZONE}')::date = (now() at time zone '${DEFAULT_TIME_ZONE}')::date`;
  const feedbackDue = `i.status not in ('cancelled', 'no_show') and i.starts_at <= now() and (exists (
    select 1 from ${INTERVIEW_PARTICIPANTS_TABLE} p where p.interview_id = i.id ${me ? `and p.user_id = ${me}` : ""}
      and not exists (select 1 from ${INTERVIEW_FEEDBACK_TABLE} f where f.interview_id = i.id and f.interviewer_id = p.user_id))
    ${me ? "" : `or (${UPCOMING} and i.ends_at < now())`})`;
  const clauses: Record<InterviewView, string> = {
    upcoming: COMING_UP_SQL,
    today: `i.status <> 'cancelled' and ${todayClause}`,
    awaiting: `${COMING_UP_SQL} and i.confirmation_status = 'pending'`,
    feedback: feedbackDue,
    completed: `i.status in ('completed', 'no_show')`,
    cancelled: `i.status = 'cancelled'`,
  };
  return clauses[view];
}

const viewOrder: Record<InterviewView, string> = {
  upcoming: "i.starts_at",
  today: "i.starts_at",
  awaiting: "i.starts_at",
  feedback: "i.starts_at desc",
  completed: "i.starts_at desc",
  cancelled: "i.cancelled_at desc nulls last",
};

/** The filters other than the tab, without archived people, plus "only mine" for interviewers without Interviews access. */
function filterWhere(actor: AdminActor, filters: Partial<InterviewFiltersInput>, params: unknown[]): string[] {
  const where = [`not ${archivedSql("a")}`];
  const add = (sql: (n: number) => string, value: unknown) => {
    params.push(value);
    where.push(sql(params.length));
  };
  const mine = (n: number) => `exists (select 1 from ${INTERVIEW_PARTICIPANTS_TABLE} p where p.interview_id = i.id and p.user_id = $${n})`;
  if (!seesAll(actor)) add(mine, actor.userId);
  if (filters.interviewer) add(mine, filters.interviewer);
  if (filters.department) add((n) => `j.department_id = $${n}`, filters.department);
  if (filters.status) add((n) => `i.status = $${n}`, filters.status);
  return where;
}

// --- Reads -------------------------------------------------------------------------

/** One tab of the Interviews list, up to 200. */
export async function listInterviews(actor: AdminActor, filters: InterviewFiltersInput): Promise<Interview[]> {
  const params: unknown[] = [];
  const where = filterWhere(actor, filters, params);
  // The viewer is a parameter only where the SQL reads it: Postgres refuses a parameter the query never uses.
  const me = filters.view === "feedback" && !seesAll(actor) ? `$${params.push(actor.userId)}` : null;
  where.push(viewWhere(filters.view, me));
  const rows = await query<InterviewRow>(`${selectInterview} where ${where.join(" and ")} order by ${viewOrder[filters.view]} limit 200`, params);
  return rows.map(toInterview);
}

/** How many interviews each tab holds under the same filters. */
export async function countInterviews(actor: AdminActor, filters: Partial<InterviewFiltersInput>): Promise<InterviewCounts> {
  const params: unknown[] = [];
  const where = filterWhere(actor, filters, params);
  const me = seesAll(actor) ? null : `$${params.push(actor.userId)}`;
  const count = (view: InterviewView) => `count(*) filter (where ${viewWhere(view, me)})::int as ${view}`;
  const row = await queryOne<InterviewCounts>(
    `select ${(["upcoming", "today", "awaiting", "feedback", "completed", "cancelled"] as const).map(count).join(", ")}
     from ${INTERVIEWS_TABLE} i
     join ${JOB_APPLICATIONS_TABLE} a on a.id = i.application_id
     left join ${JOB_OPENINGS_TABLE} j on j.id = coalesce(i.job_id, a.job_id)
     where ${where.join(" and ")}`,
    params,
  );
  return row ?? { upcoming: 0, today: 0, awaiting: 0, feedback: 0, completed: 0, cancelled: 0 };
}

/** One week of the calendar (Monday to Sunday in London), cancelled interviews included so the week tells the truth. */
export async function listInterviewWeek(actor: AdminActor, filters: Partial<InterviewFiltersInput>): Promise<InterviewWeek> {
  const start = weekStart(filters.week ?? todayIn(DEFAULT_TIME_ZONE));
  const params: unknown[] = [];
  const where = filterWhere(actor, filters, params);
  params.push(start);
  where.push(
    `i.starts_at >= ($${params.length}::date)::timestamp at time zone '${DEFAULT_TIME_ZONE}'`,
    `i.starts_at < ($${params.length}::date + 7)::timestamp at time zone '${DEFAULT_TIME_ZONE}'`,
  );
  const rows = await query<InterviewRow>(`${selectInterview} where ${where.join(" and ")} order by i.starts_at`, params);
  const interviews = rows.map(toInterview);
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index));
  return {
    start,
    days: days.map((day) => ({ day, interviews: interviews.filter((interview) => zonedParts(interview.startsAt, DEFAULT_TIME_ZONE).day === day) })),
  };
}

/**
 * One interview, for Interviews access or one of its interviewers. Null when it doesn't exist or the viewer may not
 * see it, so a link someone shouldn't have reads as missing.
 */
export async function getInterview(actor: AdminActor, id: string): Promise<Interview | null> {
  const row = await queryOne<InterviewRow>(`${selectInterview} where i.id = $1`, [id]);
  if (!row) return null;
  const interview = toInterview(row);
  return seesAll(actor) || interview.participants.some((person) => person.id === actor.userId) ? interview : null;
}

/** An interview's feedback. Interviews access reads all of it; an interviewer reads only their own, so nobody is swayed. */
export async function listInterviewFeedback(actor: AdminActor, interviewId: string): Promise<InterviewFeedback[]> {
  const all = seesAll(actor);
  const rows = await query<InterviewFeedbackRow>(
    `select f.*, coalesce(u.name, f.interviewer_name) as interviewer_name from ${INTERVIEW_FEEDBACK_TABLE} f
     left join ${USERS_TABLE} u on u.id = f.interviewer_id
     where f.interview_id = $1 ${all ? "" : "and f.interviewer_id = $2"}
     order by f.submitted_at`,
    all ? [interviewId] : [interviewId, actor.userId],
  );
  return rows.map(toInterviewFeedback);
}

/**
 * Applicants in the Interviewing stage with no interview still booked: the ones waiting for HR to book a round. Someone
 * whose interview is over and has no feedback isn't one of them; they are under Feedback due (interviewStep has the same rule).
 * Longest wait first. Moving someone to Interviewing doesn't book anything, so this is where they show up.
 */
export async function listAwaitingInterview(actor: AdminActor, filters: Partial<InterviewFiltersInput>): Promise<AwaitingInterview[]> {
  assertCan(actor, "applicants:view");
  const params: unknown[] = [];
  const department = filters.department ? `and j.department_id = $${params.push(filters.department)}` : "";
  const rows = await query<AwaitingInterviewRow>(
    `select a.id, a.name, a.email, a.phone, a.job_title, j.location as job_location, d.name as department_name, d.color as department_color,
       coalesce(a.status_changed_at, a.created_at) as waiting_since,
       (select count(*)::int from ${INTERVIEWS_TABLE} done where done.application_id = a.id and done.status = 'completed') as rounds_done
     from ${JOB_APPLICATIONS_TABLE} a
     left join ${JOB_OPENINGS_TABLE} j on j.id = a.job_id
     left join ${DEPARTMENTS_TABLE} d on d.id = j.department_id
     where a.status = 'interviewing' and ${listedSql("a")} ${department}
       and not exists (select 1 from ${INTERVIEWS_TABLE} i where i.application_id = a.id and ${COMING_UP_SQL})
       and not exists (select 1 from ${INTERVIEWS_TABLE} last where last.application_id = a.id and last.status not in ('cancelled', 'no_show')
         and (last.status <> 'completed' or exists (select 1 from ${INTERVIEW_PARTICIPANTS_TABLE} p where p.interview_id = last.id))
         and not exists (select 1 from ${INTERVIEW_FEEDBACK_TABLE} f where f.interview_id = last.id)
         and not exists (select 1 from ${INTERVIEWS_TABLE} later where later.application_id = a.id and later.status not in ('cancelled', 'no_show') and later.starts_at > last.starts_at))
     order by waiting_since
     limit 50`,
    params,
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    jobTitle: row.job_title,
    jobLocation: row.job_location,
    departmentName: row.department_name,
    departmentColor: row.department_color as DepartmentColor | null,
    waitingSince: row.waiting_since,
    roundsDone: row.rounds_done,
  }));
}

/** Shortlisted and interviewing candidates, for picking who to book. Interviewing first, then by name. */
export async function listSchedulableCandidates(actor: AdminActor): Promise<SelectOption[]> {
  assertCan(actor, "interviews:create");
  const rows = await query<{ id: string; name: string; job_title: string; status: ApplicationStatus }>(
    `select a.id, a.name, a.job_title, a.status from ${JOB_APPLICATIONS_TABLE} a
     where a.status in ('interviewing', 'shortlisted') and ${listedSql("a")}
     order by a.status = 'interviewing' desc, lower(a.name)
     limit 500`,
  );
  return rows.map((row) => ({ value: row.id, label: `${row.name} · ${row.job_title} · ${atsStages[row.status].label}` }));
}

/**
 * Everyone who can be booked together: interviewing and shortlisted candidates with no interview still to come, those
 * in Interviewing first, each with their next round. The invitation comes unfilled, since it goes to several people.
 */
export async function getBulkInterviewPlan(actor: AdminActor): Promise<BulkInterviewPlan> {
  assertCan(actor, "interviews:create");
  const [rows, template] = await Promise.all([
    query<{ id: string; name: string; email: string; job_title: string; status: ApplicationStatus; phone: string | null; next_round: number; said: InterviewPlan["said"] | null }>(
      `select a.id, a.name, a.email, a.phone, a.job_title, a.status,
         (select least(coalesce(max(i.round_number), 0) + 1, 50)::int from ${INTERVIEWS_TABLE} i where i.application_id = a.id and i.status not in ('cancelled', 'no_show')) as next_round,
         (select json_agg(json_build_object('round', i.round_number, 'recommendation', f.recommendation)) from ${INTERVIEW_FEEDBACK_TABLE} f
          join ${INTERVIEWS_TABLE} i on i.id = f.interview_id where i.application_id = a.id and i.status not in ('cancelled', 'no_show')) as said
       from ${JOB_APPLICATIONS_TABLE} a
       where a.status in ('interviewing', 'shortlisted') and ${listedSql("a")}
         and not exists (select 1 from ${INTERVIEWS_TABLE} i where i.application_id = a.id and ${COMING_UP_SQL})
       order by a.status = 'interviewing' desc, coalesce(a.status_changed_at, a.created_at)
       limit 100`,
    ),
    readEmailTemplate("interview_invitation"),
  ]);
  return {
    candidates: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      jobTitle: row.job_title,
      status: row.status,
      phone: row.phone,
      nextRound: row.next_round,
      problem: roundProblem(row.next_round, saidIn(row.said ?? [], row.next_round - 1)),
      requestKey: randomUUID(),
    })),
    template,
  };
}

/**
 * The candidate's confirm link for an interview still to come, for HR to share by hand (on WhatsApp). Null once the
 * interview has started or isn't booked any more.
 */
export async function getInterviewResponseLink(actor: AdminActor, id: string): Promise<string | null> {
  assertCan(actor, "interviews:edit");
  const row = await queryOne<{ confirmation_token: string | null }>(
    `select i.confirmation_token from ${INTERVIEWS_TABLE} i where i.id = $1 and ${UPCOMING} and i.starts_at > now()`,
    [id],
  );
  return row?.confirmation_token ? interviewResponseLink(row.confirmation_token) : null;
}

/** A candidate's interviews, every round, newest first, for their profile. */
export async function listApplicantInterviews(actor: AdminActor, applicationId: string): Promise<Interview[]> {
  assertCan(actor, "applicants:view");
  const rows = await query<InterviewRow>(`${selectInterview} where i.application_id = $1 order by i.starts_at desc`, [applicationId]);
  return rows.map(toInterview);
}

/** Every interviewer's feedback on a candidate across their rounds. Needs Interviews access. */
export async function listApplicantFeedback(actor: AdminActor, applicationId: string): Promise<InterviewFeedback[]> {
  assertCan(actor, "interviews:view");
  const rows = await query<InterviewFeedbackRow>(
    `select f.*, coalesce(u.name, f.interviewer_name) as interviewer_name, i.title as interview_title, i.round_number
     from ${INTERVIEW_FEEDBACK_TABLE} f
     join ${INTERVIEWS_TABLE} i on i.id = f.interview_id
     left join ${USERS_TABLE} u on u.id = f.interviewer_id
     where i.application_id = $1
     order by i.round_number desc, f.submitted_at`,
    [applicationId],
  );
  return rows.map(toInterviewFeedback);
}

/** What the scheduling wizard needs for one candidate: who they are, the next round and the invitation's wording. */
export async function getInterviewPlan(actor: AdminActor, applicationId: string): Promise<InterviewPlan | null> {
  assertCan(actor, "interviews:create");
  const candidate = await readCandidate(applicationId).catch((error: unknown) => {
    if (error instanceof NotFoundError) return null;
    throw error;
  });
  if (!candidate) return null;
  const [round, said, template, values] = await Promise.all([
    queryOne<{ next: number }>(
      `select coalesce(max(round_number), 0)::int + 1 as next from ${INTERVIEWS_TABLE} where application_id = $1 and status not in ('cancelled', 'no_show')`,
      [applicationId],
    ),
    listRecommendations(applicationId),
    readEmailTemplate("interview_invitation"),
    candidateValues(candidate, actor.name),
  ]);
  return {
    applicationId,
    candidateName: candidate.name,
    candidateEmail: candidate.email,
    jobTitle: candidate.job_title,
    status: candidate.status,
    phone: candidate.phone,
    nextRound: Math.min(round?.next ?? 1, 50),
    said,
    template,
    values,
  };
}

/**
 * Other upcoming interviews at the same time for the same interviewers or the same candidate. A warning for the
 * wizard, not a rule: HR may still book over it.
 */
export async function checkInterviewConflicts(actor: AdminActor, input: ConflictCheckInput): Promise<InterviewConflict[]> {
  assertCan(actor, input.excludeId ? "interviews:edit" : "interviews:create");
  const window = interviewWindow(input.day, input.time, input.duration, input.timeZone);
  if (!window) return [];
  const rows = await query<{ id: string; title: string; candidate_name: string; starts_at: Date; ends_at: Date; people: string[]; same_candidate: boolean }>(
    `select i.id, i.title, a.name as candidate_name, i.starts_at, i.ends_at,
       coalesce(array_agg(distinct u.name) filter (where p.user_id = any($3::uuid[])), '{}') as people,
       i.application_id = $4 as same_candidate
     from ${INTERVIEWS_TABLE} i
     join ${JOB_APPLICATIONS_TABLE} a on a.id = i.application_id
     left join ${INTERVIEW_PARTICIPANTS_TABLE} p on p.interview_id = i.id
     left join ${USERS_TABLE} u on u.id = p.user_id
     where ${UPCOMING} and i.starts_at < $2 and i.ends_at > $1 and ($5::uuid is null or i.id <> $5)
     group by i.id, a.name
     having bool_or(p.user_id = any($3::uuid[])) or i.application_id = $4
     order by i.starts_at
     limit 10`,
    [window.startsAt, window.endsAt, input.participantIds, input.applicationId, input.excludeId ?? null],
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    candidateName: row.candidate_name,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    people: [...row.people, ...(row.same_candidate ? [`${row.candidate_name} (the candidate)`] : [])],
  }));
}

/** What each round's interviewers recommended, for rounds that were held. */
const listRecommendations = (applicationId: string, client?: Queryable) =>
  query<InterviewPlan["said"][number] & Record<string, unknown>>(
    `select i.round_number as round, f.recommendation from ${INTERVIEW_FEEDBACK_TABLE} f join ${INTERVIEWS_TABLE} i on i.id = f.interview_id
     where i.application_id = $1 and i.status not in ('cancelled', 'no_show')`,
    [applicationId],
    client,
  );

const saidIn = (said: InterviewPlan["said"], round: number) => said.filter((item) => item.round === round).map((item) => item.recommendation);

/** Refuses a round whose earlier one didn't give the go-ahead, unless HR says why. */
async function assertRound(applicationId: string, round: number, reason: string | null): Promise<string | null> {
  const problem = roundProblem(round, saidIn(await listRecommendations(applicationId), round - 1));
  if (!problem) return null;
  if (!reason) throw new ConflictError(`${problem} Say why you’re booking round ${round} anyway.`, "roundReason");
  return reason;
}

// --- Emails --------------------------------------------------------------------------

/**
 * Emails the candidate about their interview: the invitation, a new time, a cancellation or a reminder. HR's own
 * wording is used when given (the wizard's edited invitation); otherwise the saved template, filled from the interview
 * as it is now. Confirm links go only with emails that ask for an answer. Returns whether it went.
 */
async function emailCandidate(actor: AdminActor | null, interviewId: string, key: HrEmailTemplateKey, wording?: { subject: string; body: string }): Promise<boolean> {
  const row = await queryOne<InterviewEmailRow>(
    `select i.id, i.application_id, i.title, i.round_number, i.starts_at, i.ends_at, i.time_zone, i.meeting_provider, i.meeting_url,
       i.location, i.candidate_instructions, i.confirmation_token, cu.name as created_by_name,
       coalesce((select array_agg(u.name order by u.name) from ${INTERVIEW_PARTICIPANTS_TABLE} p join ${USERS_TABLE} u on u.id = p.user_id
                 where p.interview_id = i.id), '{}') as interviewers
     from ${INTERVIEWS_TABLE} i left join ${USERS_TABLE} cu on cu.id = i.created_by
     where i.id = $1`,
    [interviewId],
  );
  if (!row) throw new NotFoundError();
  const candidate = await readCandidate(row.application_id);
  const sender = await getBillingSender();
  const values = {
    ...(await candidateValues(candidate, actor?.name ?? row.created_by_name ?? sender.name)),
    ...interviewTemplateValues(
      {
        title: row.title,
        round: row.round_number,
        startsAt: row.starts_at,
        endsAt: row.ends_at,
        timeZone: row.time_zone,
        provider: row.meeting_provider,
        meetingUrl: row.meeting_url,
        location: row.location,
        instructions: row.candidate_instructions,
      },
      row.interviewers,
    ),
  };
  const asksForAnswer = key === "interview_invitation" || key === "interview_rescheduled" || key === "interview_reminder";
  const result = await sendTemplateEmail(
    actor,
    key,
    candidate.email,
    values,
    { applicationId: row.application_id, interviewId },
    {
      join: key !== "interview_cancelled" && isVideo(row.meeting_provider) ? (row.meeting_url ?? undefined) : undefined,
      respond: asksForAnswer && row.confirmation_token ? interviewResponseLink(row.confirmation_token) : undefined,
    },
    wording,
  );
  if (result.sent && (key === "interview_invitation" || key === "interview_rescheduled")) {
    await query(`update ${INTERVIEWS_TABLE} set email_sent_at = now() where id = $1`, [interviewId]);
  }
  return result.sent;
}

/** Sends the invitation (or, for a moved interview, the new time) again, filled from the interview as it is now. */
export async function resendInterviewEmail(actor: AdminActor, id: string): Promise<boolean> {
  assertCan(actor, "interviews:edit");
  if (!canSendEmail()) throw new ConflictError("Email isn’t set up yet. Add RESEND_API_KEY and EMAIL_FROM to the environment.");
  const row = await queryOne<{ status: InterviewStatus; starts_at: Date; ends_at: Date; title: string; candidate: string; application_id: string }>(
    `select i.status, i.starts_at, i.ends_at, i.title, a.name as candidate, i.application_id from ${INTERVIEWS_TABLE} i
     join ${JOB_APPLICATIONS_TABLE} a on a.id = i.application_id where i.id = $1`,
    [id],
  );
  if (!row) throw new NotFoundError();
  if (!isComingUp({ status: row.status, startsAt: row.starts_at, endsAt: row.ends_at }, new Date())) throw new ConflictError("Only an upcoming interview’s invitation can be sent again.");
  const sent = await emailCandidate(actor, id, row.status === "rescheduled" ? "interview_rescheduled" : "interview_invitation");
  await transaction((client) =>
    logActivity(client, actor, {
      action: "send",
      entityType: ENTITY,
      entityId: id,
      summary: `${sent ? "Sent" : "Tried to send"} the ${row.title} invitation to ${row.candidate} again`,
      metadata: { applicationId: row.application_id },
    }),
  );
  return sent;
}

// --- Scheduling ----------------------------------------------------------------------

/** The interviewers, if every one is an active admin. */
async function activeInterviewers(ids: string[]): Promise<{ id: string; name: string }[]> {
  const unique = [...new Set(ids)];
  const rows = await query<{ id: string; name: string }>(
    `select u.id, u.name from ${USERS_TABLE} u join ${ADMINS_TABLE} ad on ad.user_id = u.id where ad.status = 'active' and u.id = any($1::uuid[])`,
    [unique],
  );
  if (rows.length !== unique.length) throw new ConflictError("One of the interviewers no longer has an active account. Pick them again.");
  return rows;
}

function assertFuture(startsAt: Date): void {
  if (startsAt.getTime() < Date.now() - 5 * 60_000) throw new ConflictError("Pick a time that hasn’t passed yet.");
}

/**
 * Books an interview. Pressing Schedule twice books it once (the form's request key). A new or shortlisted candidate
 * moves to Interviewing, the interviewers are told, and the invitation goes if HR chose to send it, in the words HR
 * left. The meeting link is whatever HR pasted, except on Cal.com, which books the time and makes the link first; if
 * the interview then can't be saved, that booking is cancelled again.
 * Returns the interview and whether the invitation went (null when it wasn't asked for, or the booking was a repeat).
 */
export async function scheduleInterview(actor: AdminActor, applicationId: string, input: InterviewInput): Promise<{ id: string; emailed: boolean | null }> {
  assertCan(actor, "interviews:create");
  const window = interviewWindow(input.day, input.time, input.duration, input.timeZone);
  if (!window) throw new ConflictError("Pick a real date and time.");
  assertFuture(window.startsAt);
  const people = await activeInterviewers(input.participantIds);
  const when = formatWithZone(window.startsAt, "weekdayDateTime", input.timeZone);
  await assertCanInterview(applicationId);
  const roundReason = await assertRound(applicationId, input.round, input.roundReason);

  let cal: CalInterviewBooking | null = null;
  if (input.provider === "calcom" && !input.meetingUrl) {
    const repeat = await queryOne<{ id: string }>(`select id from ${INTERVIEWS_TABLE} where request_key = $1`, [input.requestKey]);
    if (repeat) return { id: repeat.id, emailed: null };
    const candidate = await readCandidate(applicationId);
    cal = await bookCalInterview({ ...input, startsAt: window.startsAt }, { name: candidate.name, email: candidate.email });
  }

  const save = transaction(async (client) => {
    const app = await queryOne<{ name: string; status: string; job_id: string | null }>(
      `select name, status, job_id from ${JOB_APPLICATIONS_TABLE} where id = $1 for update`,
      [applicationId],
      client,
    );
    if (!app) throw new NotFoundError();
    const row = await queryOne<{ id: string }>(
      `insert into ${INTERVIEWS_TABLE}
         (application_id, job_id, title, interview_type, round_number, starts_at, ends_at, time_zone, meeting_provider, meeting_url, location,
          candidate_instructions, internal_notes, confirmation_token, request_key, created_by, cal_booking_uid, round_reason)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
       on conflict (request_key) do nothing
       returning id`,
      [
        applicationId,
        app.job_id,
        input.title,
        input.type,
        input.round,
        window.startsAt,
        cal?.endsAt ?? window.endsAt,
        input.timeZone,
        input.provider,
        isVideo(input.provider) ? (cal?.meetingUrl ?? input.meetingUrl) : null,
        isVideo(input.provider) ? null : input.location,
        input.instructions,
        input.internalNotes,
        newToken(),
        input.requestKey,
        actor.userId,
        cal?.uid ?? null,
        roundReason,
      ],
      client,
    );
    if (!row) {
      const existing = await queryOne<{ id: string }>(`select id from ${INTERVIEWS_TABLE} where request_key = $1`, [input.requestKey], client);
      if (!existing) throw new ConflictError("That interview couldn’t be booked. Try again.");
      return { id: existing.id, fresh: false };
    }
    await query(
      `insert into ${INTERVIEW_PARTICIPANTS_TABLE} (interview_id, user_id) select $1, unnest($2::uuid[]) on conflict do nothing`,
      [row.id, people.map((person) => person.id)],
      client,
    );
    await markInterviewing(client, actor, applicationId);
    await logActivity(client, actor, {
      action: "create",
      entityType: ENTITY,
      entityId: row.id,
      summary: `Scheduled ${input.title} (round ${input.round}) with ${app.name} for ${when}`,
      metadata: { applicationId, interviewers: people.map((person) => person.name), ...(roundReason ? { reason: roundReason } : {}) },
    });
    await notify(
      client,
      { userIds: people.map((person) => person.id), except: actor.userId },
      { type: "interview", title: `Interview with ${app.name}`, message: `${input.title} · ${when}`, link: interviewHref(row.id) },
    );
    return { id: row.id, fresh: true };
  });
  const booked = await save.catch(async (error: unknown) => {
    if (cal) await releaseCalBookings([cal.uid]);
    throw error;
  });
  if (cal && !booked.fresh) await releaseCalBookings([cal.uid]);

  if (!booked.fresh || !input.send) return { id: booked.id, emailed: null };
  if (!canSendEmail()) return { id: booked.id, emailed: false };
  const emailed = await emailCandidate(actor, booked.id, "interview_invitation", { subject: input.emailSubject ?? "", body: input.emailBody ?? "" });
  return { id: booked.id, emailed };
}

async function lockInterview(client: Queryable, id: string): Promise<LockedInterview> {
  const row = await queryOne<LockedInterview>(
    `select i.id, i.title, i.status, i.starts_at, i.ends_at, i.meeting_url, i.cal_booking_uid, i.application_id,
       a.name as candidate, a.email as candidate_email,
       coalesce((select array_agg(p.user_id) from ${INTERVIEW_PARTICIPANTS_TABLE} p where p.interview_id = i.id), '{}') as participant_ids
     from ${INTERVIEWS_TABLE} i join ${JOB_APPLICATIONS_TABLE} a on a.id = i.application_id
     where i.id = $1 for update of i`,
    [id],
    client,
  );
  if (!row) throw new NotFoundError();
  return row;
}

const isUpcoming = (status: InterviewStatus) => status === "scheduled" || status === "rescheduled";

/** The Cal.com booking an interview still holds: one that is over, or was cancelled, has nothing left to free. */
const heldBooking = (interview: LockedInterview) =>
  isUpcoming(interview.status) && interview.starts_at.getTime() > Date.now() ? interview.cal_booking_uid : null;

/**
 * What is already in the diary between two moments: the interviewers' interviews and, for Cal.com, everything booked
 * on its calendar from here (interviews and client meetings). `exceptId` leaves out the interview being moved.
 */
async function listBookedTimes(from: Date, to: Date, participantIds: string[], cal: boolean, exceptId: string | null): Promise<BookedTime[]> {
  const rows = await query<{ starts_at: Date; ends_at: Date; label: string; busy: boolean }>(
    `select * from (
       select i.starts_at, i.ends_at, a.name as label,
         exists (select 1 from ${INTERVIEW_PARTICIPANTS_TABLE} p where p.interview_id = i.id and p.user_id = any($3::uuid[])) as busy,
         i.cal_booking_uid is not null as on_cal
       from ${INTERVIEWS_TABLE} i join ${JOB_APPLICATIONS_TABLE} a on a.id = i.application_id
       where ${UPCOMING} and ($5::uuid is null or i.id <> $5)
       union all
       select m.starts_at, m.ends_at, 'Client meeting', false, true from ${MEETINGS_TABLE} m
       where m.status = 'scheduled' and m.cal_booking_uid is not null
     ) booked
     where starts_at < $2 and ends_at > greatest($1, now()) and (busy or ($4::boolean and on_cal))
     order by starts_at, busy desc`,
    [from, to, participantIds, cal, exceptId],
  );
  return rows.map((row) => ({ startsAt: row.starts_at, endsAt: row.ends_at, label: row.label, busy: row.busy }));
}

/**
 * One day's times for the interview forms, the booked ones marked: Cal.com's free times, or the working day's when the
 * interview isn't booked there. Moving an interview counts its own interviewers and leaves its own time free.
 */
export async function listInterviewSlots(actor: AdminActor, input: InterviewSlotsInput): Promise<InterviewSlot[]> {
  assertCan(actor, input.interviewId ? "interviews:edit" : "interviews:create");
  const from = zonedTimeToUtc(input.day, "00:00", input.timeZone);
  const to = zonedTimeToUtc(addDays(input.day, 1), "00:00", input.timeZone);
  if (!from || !to) return [];
  const moving = input.interviewId
    ? await queryOne<{ uid: string | null; people: string[] }>(
        `select i.cal_booking_uid as uid, coalesce((select array_agg(p.user_id) from ${INTERVIEW_PARTICIPANTS_TABLE} p where p.interview_id = i.id), '{}') as people
         from ${INTERVIEWS_TABLE} i where i.id = $1`,
        [input.interviewId],
      )
    : null;
  const [free, booked] = await Promise.all([
    input.cal ? listCalInterviewTimes(input.day, input.timeZone, moving?.uid ?? null) : workdaySlots(input.day, input.timeZone, input.duration, INTERVIEW_HOURS),
    listBookedTimes(from, to, moving?.people ?? input.participantIds, input.cal, input.interviewId ?? null),
  ]);
  return withBookings(free, booked, input.day, input.timeZone, input.duration);
}

/**
 * Moves an interview to a new time or place. It stays the same interview, marked rescheduled; the candidate's
 * confirmation and the reminders start again, and the old confirm link stops working. Optionally emails the candidate.
 * On Cal.com the booking moves too, or is made or cancelled when the interview moves there or away. Cal.com is called
 * while the interview's row is held, so the webhook for the same change waits and finds it already saved.
 */
export async function rescheduleInterview(actor: AdminActor, id: string, input: RescheduleInput): Promise<boolean | null> {
  assertCan(actor, "interviews:edit");
  const window = interviewWindow(input.day, input.time, input.duration, input.timeZone);
  if (!window) throw new ConflictError("Pick a real date and time.");
  assertFuture(window.startsAt);
  const when = formatWithZone(window.startsAt, "weekdayDateTime", input.timeZone);
  let made: string | null = null;
  const save = transaction(async (client) => {
    const current = await lockInterview(client, id);
    if (!isUpcoming(current.status)) throw new ConflictError("Only an upcoming interview can be moved.");
    const held = heldBooking(current);
    let cal: CalInterviewBooking | null = null;
    if (input.provider === "calcom" && !input.meetingUrl) {
      const time = { ...input, startsAt: window.startsAt };
      if (!held) {
        cal = await bookCalInterview(time, { name: current.candidate, email: current.candidate_email });
        made = cal.uid;
      } else if (current.starts_at.getTime() === window.startsAt.getTime() && current.meeting_url) {
        cal = { uid: held, meetingUrl: current.meeting_url, endsAt: current.ends_at };
      } else {
        cal = await moveCalInterview(held, time);
      }
    }
    await query(
      `update ${INTERVIEWS_TABLE} set starts_at = $2, ends_at = $3, time_zone = $4, meeting_provider = $5, meeting_url = $6, location = $7,
         status = 'rescheduled', confirmation_status = 'pending', confirmed_at = null, confirmation_token = $8, cal_booking_uid = $9,
         reminder_day_sent_at = null, reminder_hour_sent_at = null, feedback_reminded_at = null
       where id = $1`,
      [
        id,
        window.startsAt,
        cal?.endsAt ?? window.endsAt,
        input.timeZone,
        input.provider,
        isVideo(input.provider) ? (cal?.meetingUrl ?? input.meetingUrl) : null,
        isVideo(input.provider) ? null : input.location,
        newToken(),
        cal?.uid ?? null,
      ],
      client,
    );
    await logActivity(client, actor, {
      action: "update",
      entityType: ENTITY,
      entityId: id,
      summary: `Moved ${current.title} with ${current.candidate} to ${when}`,
      metadata: { applicationId: current.application_id },
    });
    await notify(
      client,
      { userIds: current.participant_ids, except: actor.userId },
      { type: "interview", title: `Interview moved: ${current.candidate}`, message: `${current.title} · now ${when}`, link: interviewHref(id) },
    );
    // Last, so a booking Cal.com won't cancel leaves the interview as it was.
    if (held && !cal) await cancelCalInterview(held);
  });
  await save.catch(async (error: unknown) => {
    if (made) await releaseCalBookings([made]);
    throw error;
  });
  if (!input.notify) return null;
  return canSendEmail() ? emailCandidate(actor, id, "interview_rescheduled") : false;
}

/**
 * Cancels an upcoming interview, with a reason for the team. Optionally tells the candidate (the reason is not
 * included). A Cal.com booking is cancelled there too, and Cal.com always tells the candidate.
 */
export async function cancelInterview(actor: AdminActor, id: string, reason: string | null, tellCandidate: boolean): Promise<boolean | null> {
  assertCan(actor, "interviews:edit");
  await transaction(async (client) => {
    const current = await lockInterview(client, id);
    if (!isUpcoming(current.status)) throw new ConflictError("Only an upcoming interview can be cancelled.");
    await query(`update ${INTERVIEWS_TABLE} set status = 'cancelled', cancelled_at = now(), cancel_reason = $2 where id = $1`, [id, reason], client);
    await logActivity(client, actor, {
      action: "cancel",
      entityType: ENTITY,
      entityId: id,
      summary: `Cancelled ${current.title} with ${current.candidate}${reason ? `: ${reason}` : ""}`,
      metadata: { applicationId: current.application_id },
    });
    await notify(
      client,
      { userIds: current.participant_ids, except: actor.userId },
      { type: "interview", title: `Interview cancelled: ${current.candidate}`, message: current.title, link: interviewHref(id) },
    );
    const held = heldBooking(current);
    if (held) await cancelCalInterview(held);
  });
  if (!tellCandidate) return null;
  return canSendEmail() ? emailCandidate(actor, id, "interview_cancelled") : false;
}

/** Marks an interview that has started as done, and asks interviewers who haven't yet for their feedback. */
export async function completeInterview(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "interviews:edit");
  await transaction(async (client) => {
    const current = await lockInterview(client, id);
    if (!isUpcoming(current.status)) throw new ConflictError("Only an upcoming interview can be marked as done.");
    if (current.starts_at.getTime() > Date.now()) throw new ConflictError("This interview hasn’t started yet.");
    await query(`update ${INTERVIEWS_TABLE} set status = 'completed', completed_at = now() where id = $1`, [id], client);
    await logActivity(client, actor, {
      action: "status",
      entityType: ENTITY,
      entityId: id,
      summary: `Marked ${current.title} with ${current.candidate} as done`,
      metadata: { applicationId: current.application_id },
    });
    const waiting = await query<{ user_id: string }>(
      `select p.user_id from ${INTERVIEW_PARTICIPANTS_TABLE} p where p.interview_id = $1
         and not exists (select 1 from ${INTERVIEW_FEEDBACK_TABLE} f where f.interview_id = p.interview_id and f.interviewer_id = p.user_id)`,
      [id],
      client,
    );
    if (waiting.length) {
      await notify(
        client,
        { userIds: waiting.map((row) => row.user_id), except: actor.userId },
        { type: "interview", title: `Feedback due: ${current.candidate}`, message: `${current.title} is done. Leave your feedback.`, link: interviewHref(id) },
      );
    }
  });
}

/** Marks an interview the candidate didn't turn up for. It asks nobody for feedback, and the round can be booked again. */
export async function markNoShow(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "interviews:edit");
  await transaction(async (client) => {
    const current = await lockInterview(client, id);
    if (!isUpcoming(current.status) && current.status !== "completed") throw new ConflictError("This interview is already settled.");
    if (current.starts_at.getTime() > Date.now()) throw new ConflictError("This interview hasn’t started yet.");
    const feedback = await queryOne(`select 1 from ${INTERVIEW_FEEDBACK_TABLE} where interview_id = $1 limit 1`, [id], client);
    if (feedback) throw new ConflictError("Someone has left feedback on this interview, so they did turn up.");
    await query(`update ${INTERVIEWS_TABLE} set status = 'no_show', completed_at = now() where id = $1`, [id], client);
    await logActivity(client, actor, {
      action: "status",
      entityType: ENTITY,
      entityId: id,
      summary: `${current.candidate} didn’t turn up for ${current.title}`,
      metadata: { applicationId: current.application_id },
    });
  });
}

/** The team's private notes on an interview. Never shown to the candidate. */
export async function setInterviewNotes(actor: AdminActor, id: string, notes: string | null): Promise<void> {
  assertCan(actor, "interviews:edit");
  await transaction(async (client) => {
    const current = await lockInterview(client, id);
    await query(`update ${INTERVIEWS_TABLE} set internal_notes = $2 where id = $1`, [id, notes], client);
    await logActivity(client, actor, {
      action: "update",
      entityType: ENTITY,
      entityId: id,
      summary: `Updated the notes on ${current.title} with ${current.candidate}`,
      metadata: { applicationId: current.application_id },
    });
  });
}

/** Records the candidate's answer by hand, e.g. when they replied by email instead of using their link. */
export async function setInterviewConfirmation(actor: AdminActor, id: string, status: ConfirmationStatus): Promise<void> {
  assertCan(actor, "interviews:edit");
  await transaction(async (client) => {
    const current = await lockInterview(client, id);
    if (!isComingUp({ status: current.status, startsAt: current.starts_at, endsAt: current.ends_at }, new Date())) throw new ConflictError("Only an upcoming interview can be confirmed.");
    await query(
      `update ${INTERVIEWS_TABLE} set confirmation_status = $2, confirmed_at = case when $2 = 'pending' then null else now() end where id = $1`,
      [id, status],
      client,
    );
    await logActivity(client, actor, {
      action: "update",
      entityType: ENTITY,
      entityId: id,
      summary: `Marked ${current.title} with ${current.candidate} as ${status === "confirmed" ? "confirmed" : status === "declined" ? "needing another time" : "awaiting confirmation"}`,
      metadata: { applicationId: current.application_id },
    });
  });
}

/** Deletes an interview and its feedback. Admins only, for mistakes; a real interview that won't happen is cancelled instead. */
export async function deleteInterview(actor: AdminActor, id: string): Promise<string> {
  if (actor.role !== "admin") throw new PermissionError("Only an admin can delete an interview. Cancel it instead.");
  return transaction(async (client) => {
    const current = await lockInterview(client, id);
    await query(`delete from ${INTERVIEWS_TABLE} where id = $1`, [id], client);
    await logActivity(client, actor, {
      action: "delete",
      entityType: ENTITY,
      entityId: id,
      summary: `Deleted ${current.title} with ${current.candidate}`,
      metadata: { applicationId: current.application_id },
    });
    const held = heldBooking(current);
    if (held) await cancelCalInterview(held);
    return current.application_id;
  });
}

// --- Feedback ------------------------------------------------------------------------

/**
 * An interviewer's feedback, once the interview has started. Only the interview's own interviewers can leave it; it
 * can be changed until the candidate is selected or turned down. HR is told.
 */
export async function submitFeedback(actor: AdminActor, interviewId: string, input: FeedbackInput): Promise<void> {
  await transaction(async (client) => {
    const row = await queryOne<{ title: string; status: string; starts_at: Date; application_id: string; candidate: string; decided: boolean; mine: boolean; existing: boolean }>(
      `select i.title, i.status, i.starts_at, i.application_id, a.name as candidate, a.status in ('selected', 'rejected', 'talent_pool', 'withdrawn') as decided,
         exists (select 1 from ${INTERVIEW_PARTICIPANTS_TABLE} p where p.interview_id = i.id and p.user_id = $2) as mine,
         exists (select 1 from ${INTERVIEW_FEEDBACK_TABLE} f where f.interview_id = i.id and f.interviewer_id = $2) as existing
       from ${INTERVIEWS_TABLE} i join ${JOB_APPLICATIONS_TABLE} a on a.id = i.application_id
       where i.id = $1 for update of i`,
      [interviewId, actor.userId],
      client,
    );
    if (!row) throw new NotFoundError();
    if (!row.mine) throw new PermissionError("Only this interview’s interviewers can leave feedback.");
    if (row.status === "cancelled") throw new ConflictError("This interview was cancelled.");
    if (row.status === "no_show") throw new ConflictError("They didn’t turn up for this interview, so there is no feedback to give.");
    if (row.starts_at.getTime() > Date.now()) throw new ConflictError("Feedback opens once the interview has started.");
    if (row.existing && row.decided) throw new ConflictError(`${row.candidate} has been decided, so feedback can no longer be changed.`);
    await query(
      `insert into ${INTERVIEW_FEEDBACK_TABLE} (interview_id, interviewer_id, rating, technical, communication, role_fit, recommendation, comments)
       values ($1, $2, $3, $4, $5, $6, $7, $8)
       on conflict (interview_id, interviewer_id) do update set
         rating = excluded.rating, technical = excluded.technical, communication = excluded.communication, role_fit = excluded.role_fit,
         recommendation = excluded.recommendation, comments = excluded.comments`,
      [
        interviewId,
        actor.userId,
        Math.round((input.technical + input.communication + input.roleFit) / 3),
        input.technical,
        input.communication,
        input.roleFit,
        input.recommendation,
        input.comments,
      ],
      client,
    );
    await logActivity(client, actor, {
      action: row.existing ? "update" : "create",
      entityType: ENTITY,
      entityId: interviewId,
      summary: `${row.existing ? "Updated" : "Left"} feedback on ${row.title} with ${row.candidate}`,
      metadata: { applicationId: row.application_id, feedback: true },
    });
    await notify(
      client,
      { permission: "interviews:view", except: actor.userId },
      {
        type: "interview",
        title: `Feedback: ${row.candidate}`,
        message: `${actor.name} on ${row.title}: ${recommendations[input.recommendation].label}`,
        link: interviewHref(interviewId),
      },
    );
  });
}

// --- The candidate's answer ----------------------------------------------------------

const TOKEN_SHAPE = /^[A-Za-z0-9_-]{20,64}$/;

/**
 * The candidate's page for one interview, by the link in their email. Shown until a while after it ends; they can
 * answer until it starts. Carries nothing internal.
 */
export async function getPublicInterview(token: string): Promise<PublicInterview | null> {
  if (!TOKEN_SHAPE.test(token)) return null;
  const row = await queryOne<{
    name: string;
    job_title: string;
    title: string;
    round_number: number;
    starts_at: Date;
    ends_at: Date;
    time_zone: string;
    meeting_provider: MeetingProvider;
    meeting_url: string | null;
    location: string | null;
    candidate_instructions: string | null;
    status: PublicInterview["status"];
    confirmation_status: ConfirmationStatus;
  }>(
    `select a.name, a.job_title, i.title, i.round_number, i.starts_at, i.ends_at, i.time_zone, i.meeting_provider, i.meeting_url, i.location,
       i.candidate_instructions, i.status, i.confirmation_status
     from ${INTERVIEWS_TABLE} i join ${JOB_APPLICATIONS_TABLE} a on a.id = i.application_id
     where i.confirmation_token = $1 and i.ends_at > now() - make_interval(hours => $2)`,
    [token, CONFIRMATION_LINK_GRACE_HOURS],
  );
  if (!row) return null;
  const sender = await getBillingSender();
  return {
    firstName: row.name.trim().split(/\s+/)[0] ?? row.name,
    jobTitle: row.job_title,
    company: sender.name,
    title: row.title,
    round: row.round_number,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    timeZone: row.time_zone,
    provider: row.meeting_provider,
    meetingUrl: row.meeting_url,
    location: row.location,
    instructions: row.candidate_instructions,
    status: row.status,
    confirmation: row.confirmation_status,
    answerable: isUpcoming(row.status) && row.starts_at.getTime() > Date.now(),
  };
}

/** The candidate confirms or asks for another time from their link. HR and the interviewers are told. */
export async function respondToInterview(token: string, answer: "confirmed" | "declined"): Promise<void> {
  if (!TOKEN_SHAPE.test(token)) throw new NotFoundError();
  await transaction(async (client) => {
    const row = await queryOne<{ id: string; title: string; status: InterviewStatus; starts_at: Date; application_id: string; name: string; email: string; participant_ids: string[] }>(
      `select i.id, i.title, i.status, i.starts_at, i.application_id, a.name, a.email,
         coalesce((select array_agg(p.user_id) from ${INTERVIEW_PARTICIPANTS_TABLE} p where p.interview_id = i.id), '{}') as participant_ids
       from ${INTERVIEWS_TABLE} i join ${JOB_APPLICATIONS_TABLE} a on a.id = i.application_id
       where i.confirmation_token = $1 for update of i`,
      [token],
      client,
    );
    if (!row) throw new NotFoundError();
    if (!isUpcoming(row.status) || row.starts_at.getTime() <= Date.now()) {
      throw new ConflictError("This interview can no longer be answered here. Please reply to the email instead.");
    }
    await query(`update ${INTERVIEWS_TABLE} set confirmation_status = $2, confirmed_at = now() where id = $1`, [row.id, answer], client);
    const said = answer === "confirmed" ? "confirmed" : "asked for another time for";
    await logActivity(client, { userId: null, email: row.email }, {
      action: "respond",
      entityType: ENTITY,
      entityId: row.id,
      summary: `${row.name} ${said} ${row.title}`,
      metadata: { applicationId: row.application_id, answer },
    });
    await notify(
      client,
      { permission: "interviews:view", also: row.participant_ids },
      { type: "interview", title: `${row.name} ${said} their interview`, message: row.title, link: interviewHref(row.id) },
    );
  });
}

// --- Reminders -----------------------------------------------------------------------

/**
 * Reminds candidates who are still in the running a day and about an hour before their interview, and tells the interviewers the hour before.
 * Each reminder is claimed in the database before it is sent, so two runs at once never send it twice. Only
 * interviews whose invitation went at least an hour ago are reminded (a same-day booking needs no reminder of a day).
 * Run it every 15 minutes from a scheduler that sends the cron secret; it does nothing without email set up.
 */
export async function sendInterviewReminders(): Promise<{ day: number; hour: number }> {
  if (!canSendEmail()) return { day: 0, hour: 0 };
  const claim = (column: "reminder_day_sent_at" | "reminder_hour_sent_at", within: string, after: string) =>
    query<{ id: string; title: string; starts_at: Date; candidate: string; participant_ids: string[] }>(
      `update ${INTERVIEWS_TABLE} i set ${column} = now()
       from ${JOB_APPLICATIONS_TABLE} a
       where a.id = i.application_id and a.status not in ('rejected', 'talent_pool', 'withdrawn') and ${UPCOMING} and i.confirmation_status <> 'declined' and i.${column} is null
         and i.email_sent_at is not null and i.email_sent_at < now() - interval '1 hour'
         and i.starts_at > now() + ${after} and i.starts_at <= now() + ${within}
       returning i.id, i.title, i.starts_at, a.name as candidate,
         coalesce((select array_agg(p.user_id) from ${INTERVIEW_PARTICIPANTS_TABLE} p where p.interview_id = i.id), '{}') as participant_ids`,
    );
  // The day reminder stops where the hour one starts, so nobody gets both at once.
  const day = await claim("reminder_day_sent_at", `interval '${REMINDER_DAY_HOURS} hours'`, `interval '${REMINDER_HOUR_MINUTES} minutes'`);
  const hour = await claim("reminder_hour_sent_at", `interval '${REMINDER_HOUR_MINUTES} minutes'`, "interval '0 minutes'");
  let sentDay = 0;
  let sentHour = 0;
  for (const interview of day) if (await emailCandidate(null, interview.id, "interview_reminder")) sentDay += 1;
  for (const interview of hour) {
    if (await emailCandidate(null, interview.id, "interview_reminder")) sentHour += 1;
    if (interview.participant_ids.length) {
      await transaction((client) =>
        notify(
          client,
          { userIds: interview.participant_ids },
          {
            type: "interview",
            title: `Interview soon: ${interview.candidate}`,
            message: `${interview.title} · ${formatWithZone(interview.starts_at, "time", DEFAULT_TIME_ZONE)}`,
            link: interviewHref(interview.id),
          },
        ),
      );
    }
  }
  return { day: sentDay, hour: sentHour };
}

/** An interview's emails, newest first. */
export async function listInterviewEmails(actor: AdminActor, interviewId: string): Promise<EmailLog[]> {
  assertCan(actor, "interviews:view");
  return listCandidateEmailLog({ interviewId });
}
