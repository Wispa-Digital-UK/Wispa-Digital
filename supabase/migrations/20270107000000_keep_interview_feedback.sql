-- HR: interview feedback stays when an interviewer's account is deleted, with their name. Safe to re-run. Read by the server only.
--
-- Until now the database deleted a person's feedback together with their account. This adds one empty column for the name
-- and changes that rule. No feedback, interview or account is changed by running it. The code that is live now keeps
-- working: it shows "A former team member" until the code that reads the name is deployed.

alter table interview_feedback add column if not exists interviewer_name text;

-- Feedback can now outlive the account it came from.
alter table interview_feedback alter column interviewer_id drop not null;
alter table interview_feedback drop constraint if exists interview_feedback_interviewer_id_fkey;
alter table interview_feedback add constraint interview_feedback_interviewer_id_fkey
  foreign key (interviewer_id) references users (id) on delete set null;

-- Writes the name on their feedback just before the account goes.
create or replace function keep_interviewer_name() returns trigger language plpgsql set search_path = public as $$
begin
  update interview_feedback set interviewer_name = old.name where interviewer_id = old.id;
  return old;
end $$;
drop trigger if exists users_keep_interviewer_name on users;
create trigger users_keep_interviewer_name before delete on users for each row execute function keep_interviewer_name();

-- That isn't an edit, so the feedback keeps its own date.
drop trigger if exists interview_feedback_set_updated_at on interview_feedback;
create trigger interview_feedback_set_updated_at before update on interview_feedback for each row
  when (new.interviewer_id is not null and new.interviewer_name is not distinct from old.interviewer_name)
  execute function set_updated_at();
