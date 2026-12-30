import "server-only";
import { query } from "@/lib/db";
import { archivedSql } from "@/models/archive";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { appliedOnSql, DRIVE_ACCOUNTS_TABLE, DRIVE_COPIES_TABLE } from "@/models/drive";
import { DEPARTMENTS_TABLE, INTERVIEW_FEEDBACK_TABLE, INTERVIEW_PARTICIPANTS_TABLE, INTERVIEWS_TABLE, OFFERS_TABLE } from "@/models/hiring";
import { APPLICATION_NOTES_TABLE, JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { APPLICATION_DECISIONS_TABLE, CV_SCREENINGS_TABLE, TOTAL_SQL } from "@/models/screening";
import { ACTIVITY_LOG_TABLE, USERS_TABLE } from "@/models/system";
import type { BackupTables, CandidateListRow, ExportRow } from "@/types/drive";

/* What goes into the Excel files. The archived and the people on closed jobs are in them too. */

/** Everyone who applied, newest first. Without the Drive tables, nobody has a copy yet. */
export async function candidateList(withCopies: boolean): Promise<CandidateListRow[]> {
  const copies = withCopies
    ? `left join lateral (
         select c.file_name, c.folder_key, d.email from ${DRIVE_COPIES_TABLE} c join ${DRIVE_ACCOUNTS_TABLE} d on d.id = c.account_id
         where c.application_id = a.id and c.cv_path = a.cv_path and c.status = 'saved' and c.remove_asked_at is null limit 1
       ) copy on true`
    : "left join (select null::text as file_name, null::text as folder_key, null::text as email) copy on true";
  return query<CandidateListRow>(
    `select a.id, a.name, a.email, a.phone, dp.name as department, coalesce(j.title, a.job_title) as job_title, ${appliedOnSql("a")} as applied_on, a.status,
       a.joined_to is not null as joined, ${archivedSql("a")} as archived, ${TOTAL_SQL} as score, a.cv_path, copy.file_name, copy.folder_key, copy.email as account_email
     from ${JOB_APPLICATIONS_TABLE} a
     left join ${JOB_OPENINGS_TABLE} j on j.id = a.job_id
     left join ${DEPARTMENTS_TABLE} dp on dp.id = j.department_id
     left join ${CV_SCREENINGS_TABLE} r on r.application_id = a.id and r.latest
     ${copies}
     order by a.created_at desc, a.id`,
  );
}

const ABOUT = `a.id as application_id, a.name, a.job_title`;

export async function backupTables(): Promise<BackupTables> {
  const of = (columns: string, from: string, order: string) => query<ExportRow>(`select ${ABOUT}, ${columns} from ${from} order by ${order}`);
  const [applications, notes, interviews, feedback, scores, decisions, history, offers, jobs] = await Promise.all([
    of(
      `a.location, a.linkedin_url, a.github_url, a.portfolio_url, a.rating, a.cover_letter, a.hiring_progress, a.hired_at, a.rejection_reason, to_jsonb(a) ->> 'archived_at' as archived_at,
       (select string_agg(concat(q.item ->> 'question', E'\\n', q.item ->> 'answer'), E'\\n\\n') from jsonb_array_elements(a.screening_answers) q(item)) as answers`,
      `${JOB_APPLICATIONS_TABLE} a`,
      "a.created_at desc",
    ),
    of("n.created_at, u.name as author, n.body", `${APPLICATION_NOTES_TABLE} n join ${JOB_APPLICATIONS_TABLE} a on a.id = n.application_id left join ${USERS_TABLE} u on u.id = n.author_id`, "n.created_at desc"),
    of(
      `i.title, i.interview_type, i.round_number, i.starts_at, i.status, i.internal_notes,
       (select string_agg(u.name, ', ' order by u.name) from ${INTERVIEW_PARTICIPANTS_TABLE} p join ${USERS_TABLE} u on u.id = p.user_id where p.interview_id = i.id) as interviewers`,
      `${INTERVIEWS_TABLE} i join ${JOB_APPLICATIONS_TABLE} a on a.id = i.application_id`,
      "i.starts_at desc",
    ),
    of(
      `i.title, coalesce(u.name, to_jsonb(f) ->> 'interviewer_name') as interviewer, f.submitted_at, f.technical, f.communication, f.role_fit, f.rating, f.recommendation, f.comments, f.strengths, f.concerns`,
      `${INTERVIEW_FEEDBACK_TABLE} f join ${INTERVIEWS_TABLE} i on i.id = f.interview_id join ${JOB_APPLICATIONS_TABLE} a on a.id = i.application_id left join ${USERS_TABLE} u on u.id = f.interviewer_id`,
      "f.submitted_at desc",
    ),
    of(`r.created_at, ${TOTAL_SQL} as score, r.suggestion, r.summary, r.latest`, `${CV_SCREENINGS_TABLE} r join ${JOB_APPLICATIONS_TABLE} a on a.id = r.application_id`, "r.created_at desc"),
    of("x.created_at, x.decided_by_name, x.kind, x.from_stage, x.to_stage, x.reason", `${APPLICATION_DECISIONS_TABLE} x join ${JOB_APPLICATIONS_TABLE} a on a.id = x.application_id`, "x.created_at desc"),
    of(
      "l.created_at, l.actor_email, l.summary",
      `${ACTIVITY_LOG_TABLE} l join ${JOB_APPLICATIONS_TABLE} a on a.id::text = case when l.entity_type = 'job_application' then l.entity_id when l.entity_type in ('interview', 'hr_document') then l.metadata ->> 'applicationId' end`,
      "l.created_at desc",
    ),
    of("o.status, o.created_at, o.sent_at, o.answered_at, o.joining_date::text as joining_date, o.decline_reason", `${OFFERS_TABLE} o join ${JOB_APPLICATIONS_TABLE} a on a.id = o.application_id`, "o.created_at desc"),
    query<ExportRow>(
      `select j.title, d.name as department, j.status, j.location, j.created_at, j.closed_at, j.summary, array_to_string(j.requirements, E'\\n') as requirements
       from ${JOB_OPENINGS_TABLE} j join ${DEPARTMENTS_TABLE} d on d.id = j.department_id order by j.created_at desc`,
    ),
  ]);
  return { applications, notes, interviews, feedback, scores, decisions, history, offers, jobs };
}
