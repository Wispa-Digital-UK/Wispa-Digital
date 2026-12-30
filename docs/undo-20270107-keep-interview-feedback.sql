-- Takes back supabase/migrations/20270107000000_keep_interview_feedback.sql. Not a migration: run it by hand, only after
-- the code from before it is deployed again: the newer code reads the name.
-- Afterwards, deleting an interviewer's account deletes their feedback again. It stops, and changes nothing, if feedback
-- from a deleted account is already being kept: the old rule has no place for it.

begin;
do $$ begin
  if exists (select 1 from interview_feedback where interviewer_id is null) then
    raise exception 'Some feedback belongs to deleted accounts. Undoing this would lose it, so nothing was changed.';
  end if;
end $$;
drop trigger if exists users_keep_interviewer_name on users;
drop function if exists keep_interviewer_name();
alter table interview_feedback drop constraint if exists interview_feedback_interviewer_id_fkey;
alter table interview_feedback alter column interviewer_id set not null;
alter table interview_feedback add constraint interview_feedback_interviewer_id_fkey
  foreign key (interviewer_id) references users (id) on delete cascade;
drop trigger if exists interview_feedback_set_updated_at on interview_feedback;
create trigger interview_feedback_set_updated_at before update on interview_feedback for each row execute function set_updated_at();
alter table interview_feedback drop column if exists interviewer_name;
delete from schema_migrations where name = '20270107000000_keep_interview_feedback.sql';
commit;
