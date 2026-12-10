-- HR: a role that sees hiring only (applicants and job openings).
alter table admins drop constraint if exists admins_role_check;
alter table admins add constraint admins_role_check check (role in ('owner', 'admin', 'hr', 'editor'));
