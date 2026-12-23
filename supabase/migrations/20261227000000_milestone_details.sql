-- A milestone can say what it covers, so the client knows what was finished when it is reached: the portal shows it
-- under the title, and the notice and the progress digest carry it. Safe to re-run.
alter table project_milestones add column if not exists description text;
alter table project_milestones drop constraint if exists project_milestones_description_check;
alter table project_milestones add constraint project_milestones_description_check check (description is null or length(description) <= 1000);
