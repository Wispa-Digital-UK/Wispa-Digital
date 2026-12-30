import { archivedSql, listedSql } from "@/models/archive";
import { APPLICANT_MATCHES_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";

/*
 * Telling the same person apart from two people, as SQL. Phones are compared by their last nine digits, so 0300 1234567
 * and +92 300 1234567 are the same number. Names are compared without spaces, case or punctuation.
 */

const digits = (alias: string) => `regexp_replace(coalesce(${alias}.phone, ''), '\\D', '', 'g')`;

/** A phone number's last nine digits; null for one too short to tell people apart. */
export const phoneKeySql = (alias: string) => `case when length(${digits(alias)}) >= 9 then right(${digits(alias)}, 9) end`;

export const nameKeySql = (alias: string) => `regexp_replace(lower(${alias}.name), '[^[:alnum:]]', '', 'g')`;

/** Surely the same person: name and email are the same, and so is the phone when both gave one. */
export const samePersonSql = (a: string, b: string) =>
  `(lower(${a}.email) = lower(${b}.email) and ${nameKeySql(a)} = ${nameKeySql(b)} and coalesce(${phoneKeySql(a)} = ${phoneKeySql(b)}, true))`;

/** Applications `a` and `b` that share an email, a phone or the file itself, once each (`a` has the smaller id), with what HR said about them as `m`. */
export const LOOK_ALIKE_SQL = `(
    with heads as (
      select h.id, lower(h.email) as email_key, ${phoneKeySql("h")} as phone_key, h.cv_hash from ${JOB_APPLICATIONS_TABLE} h where ${listedSql("h")}
    )
    select a.id as first_id, b.id as second_id from heads a join heads b on b.email_key = a.email_key and a.id < b.id
    union select a.id, b.id from heads a join heads b on b.phone_key = a.phone_key and a.id < b.id
    union select a.id, b.id from heads a join heads b on b.cv_hash = a.cv_hash and a.id < b.id
  ) p
  join ${JOB_APPLICATIONS_TABLE} a on a.id = p.first_id
  join ${JOB_APPLICATIONS_TABLE} b on b.id = p.second_id
  left join ${APPLICANT_MATCHES_TABLE} m on m.first_id = p.first_id and m.second_id = p.second_id`;

/** Of those, the ones a person still has to look at. The same person applying for another job needs no question. */
export const TO_ASK_SQL = `m.first_id is null and not (a.job_id is distinct from b.job_id and ${samePersonSql("a", "b")})`;

/**
 * Someone's other applications `b`, for the application in `$1` (`a`): for other jobs, made from one another, or for the same
 * job when one of the two is archived.
 */
export const OTHER_APPLICATIONS_SQL = `from ${JOB_APPLICATIONS_TABLE} a
  join ${JOB_APPLICATIONS_TABLE} b on b.id <> a.id and b.joined_to is null
  left join ${APPLICANT_MATCHES_TABLE} m on m.first_id = least(a.id, b.id) and m.second_id = greatest(a.id, b.id)
  where a.id = $1 and coalesce(m.same_person, (b.job_id is distinct from a.job_id or ${archivedSql("a")} or ${archivedSql("b")}) and ${samePersonSql("a", "b")}
    or b.copied_from = a.id or a.copied_from = b.id)`;
