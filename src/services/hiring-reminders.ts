import "server-only";
import { atsStages } from "@/config/ats";
import { query, transaction } from "@/lib/db";
import { applicantHref, applicantsHref, interviewHref } from "@/lib/hiring-links";
import { plural } from "@/lib/text";
import { listedSql } from "@/models/archive";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { INTERVIEW_FEEDBACK_TABLE, INTERVIEW_PARTICIPANTS_TABLE, INTERVIEWS_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { ADMINS_TABLE } from "@/models/system";
import { LATE_SQL, limitSql } from "@/models/waiting";
import { notify } from "@/services/notifications";
import type { Queryable } from "@/types/db";
import type { LateFeedbackRow, LatePersonRow } from "@/types/hiring";

/*
 * Reminders inside the admin for people who have waited too long. Each wait is mentioned once. Nobody is moved, and
 * nothing is emailed.
 */

/** Interviews older than this aren't chased: feedback from before this began would come all at once. */
const FEEDBACK_DAYS_BACK = 30;

/** Who hears about jobs without a recruiter: the HR team, or the admins when there is none. */
async function fallbackPeople(client: Queryable): Promise<string[]> {
  const rows = await query<{ user_id: string; role: string }>(`select user_id, role from ${ADMINS_TABLE} where status = 'active' and role in ('hr', 'admin')`, [], client);
  const hr = rows.filter((row) => row.role === "hr");
  return (hr.length ? hr : rows).map((row) => row.user_id);
}

const activeOnly = `(select ad.user_id from ${ADMINS_TABLE} ad where ad.user_id = j.recruiter_id and ad.status = 'active')`;

/** Tells each job's recruiter who is late, in one message per recruiter. */
async function remindStages(client: Queryable): Promise<number> {
  const rows = await query<LatePersonRow>(
    `with late as (
       select a.id from ${JOB_APPLICATIONS_TABLE} a where a.late_reminded_at is null and ${LATE_SQL} order by a.id limit 500 for update of a skip locked
     )
     update ${JOB_APPLICATIONS_TABLE} a set late_reminded_at = now() from late
     where a.id = late.id
     returning a.id, a.name, a.status, (select ${activeOnly} from ${JOB_OPENINGS_TABLE} j where j.id = a.job_id) as recruiter_id`,
    [],
    client,
  );
  if (!rows.length) return 0;
  const fallback = await fallbackPeople(client);
  for (const recruiter of new Set(rows.map((row) => row.recruiter_id))) {
    const people = rows.filter((row) => row.recruiter_id === recruiter);
    const names = people.slice(0, 3).map((person) => `${person.name} (${atsStages[person.status].label})`);
    await notify(
      client,
      { userIds: recruiter ? [recruiter] : fallback },
      {
        type: "application",
        title: `${plural(people.length, "person has", "people have")} waited too long`,
        message: `${names.join(", ")}${people.length > names.length ? ` and ${people.length - names.length} more` : ""}`,
        link: people.length === 1 ? applicantHref(people[0].id) : applicantsHref({ late: "yes" }),
      },
    );
  }
  return rows.length;
}

/** Tells interviewers whose feedback is late, and the job's recruiter. */
async function remindFeedback(client: Queryable): Promise<number> {
  const rows = await query<LateFeedbackRow>(
    `with late as (
       select i.id from ${INTERVIEWS_TABLE} i join ${JOB_APPLICATIONS_TABLE} a on a.id = i.application_id and a.status = 'interviewing' and ${listedSql("a")}
       where i.feedback_reminded_at is null and i.status not in ('cancelled', 'no_show')
         and i.ends_at < now() - make_interval(days => ${limitSql("feedback")}::int) and i.ends_at > now() - interval '${FEEDBACK_DAYS_BACK} days'
         and exists (select 1 from ${INTERVIEW_PARTICIPANTS_TABLE} p where p.interview_id = i.id
           and not exists (select 1 from ${INTERVIEW_FEEDBACK_TABLE} f where f.interview_id = i.id and f.interviewer_id = p.user_id))
       limit 200 for update of i skip locked
     )
     update ${INTERVIEWS_TABLE} i set feedback_reminded_at = now() from late, ${JOB_APPLICATIONS_TABLE} a
     where i.id = late.id and a.id = i.application_id
     returning i.id, i.title, a.name, (select ${activeOnly} from ${JOB_OPENINGS_TABLE} j where j.id = a.job_id) as recruiter_id,
       array(select p.user_id from ${INTERVIEW_PARTICIPANTS_TABLE} p join ${ADMINS_TABLE} ad on ad.user_id = p.user_id and ad.status = 'active' where p.interview_id = i.id
         and not exists (select 1 from ${INTERVIEW_FEEDBACK_TABLE} f where f.interview_id = i.id and f.interviewer_id = p.user_id)) as interviewers`,
    [],
    client,
  );
  if (!rows.length) return 0;
  const fallback = await fallbackPeople(client);
  for (const row of rows) {
    const link = interviewHref(row.id);
    await notify(client, { userIds: row.interviewers }, { type: "interview", title: `Your feedback on ${row.name} is late`, message: row.title, link });
    const team = (row.recruiter_id ? [row.recruiter_id] : fallback).filter((id) => !row.interviewers.includes(id));
    await notify(client, { userIds: team }, { type: "interview", title: `Feedback on ${row.name} is late`, message: row.title, link });
  }
  return rows.length;
}

/** One round of reminders. Claiming and telling happen together, so a failed run is simply tried again. */
export async function remindLate(): Promise<{ people: number; feedback: number }> {
  const people = await transaction(remindStages);
  const feedback = await transaction(remindFeedback);
  return { people, feedback };
}
