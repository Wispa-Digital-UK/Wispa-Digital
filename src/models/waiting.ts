import { defaultLimits, OFFER_ENDING_DAYS } from "@/config/hiring";
import { COMING_UP_SQL } from "@/lib/interviews";
import { listedSql } from "@/models/archive";
import { HIRING_SETTINGS_TABLE, INTERVIEWS_TABLE } from "@/models/hiring";
import type { StageLimit } from "@/types/models/hiring";

/** A time limit in days: the saved one, or the one it starts with. */
export const limitSql = (limit: StageLimit): string => `coalesce((select hs.${limit}_days from ${HIRING_SETTINGS_TABLE} hs), ${defaultLimits[limit]})`;

/** Since when an application `a` has waited where it is. A round of interviews starts again when one ends. */
export const WAITING_SINCE_SQL = `case a.status
  when 'interviewing' then greatest(coalesce(a.status_changed_at, a.created_at),
    (select max(i.ends_at) from ${INTERVIEWS_TABLE} i where i.application_id = a.id and i.status <> 'cancelled' and i.ends_at < now()))
  when 'selected' then coalesce(a.hiring_progress_at, a.status_changed_at, a.created_at)
  else coalesce(a.status_changed_at, a.created_at) end`;

/** Whether `a` has waited longer than its stage allows. Someone with an interview still to come isn't late. */
export const LATE_SQL = `(${listedSql("a")} and a.status in ('new', 'shortlisted', 'waitlist', 'interviewing', 'selected')
  and (a.status <> 'selected' or coalesce(a.hiring_progress, 'selected') in ('selected', 'offer_pending', 'offer_sent'))
  and ${WAITING_SINCE_SQL} < now() - make_interval(days => (case a.status
    when 'new' then ${limitSql("review")} when 'shortlisted' then ${limitSql("shortlisted")} when 'waitlist' then ${limitSql("waitlist")}
    when 'interviewing' then ${limitSql("interview")} else ${limitSql("offer")} end)::int)
  and not exists (select 1 from ${INTERVIEWS_TABLE} i where i.application_id = a.id and ${COMING_UP_SQL}))`;

/** Whether the sent offer `o` has run out, and whether it is about to. Days are counted in London. */
export const OFFER_OVER_SQL = "(o.status = 'sent' and o.expires_on < (now() at time zone 'Europe/London')::date)";
export const OFFER_ENDING_SQL = `(o.status = 'sent' and o.expires_on between (now() at time zone 'Europe/London')::date and (now() at time zone 'Europe/London')::date + ${OFFER_ENDING_DAYS})`;
