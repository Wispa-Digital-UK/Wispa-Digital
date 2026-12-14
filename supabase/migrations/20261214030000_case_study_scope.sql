-- A case study's scope of work: the short list under "What we worked on" on its page.

alter table case_studies
  add column if not exists scope text[] not null default '{}';

update case_studies
set scope = array['Commerce UX & CRO', 'Campaign creative', 'AI product imagery', 'Content operations']
where slug = 'furniture-instore-commerce' and scope = '{}';

update case_studies
set scope = array['Brand evolution', 'UX & conversion', 'Modular PDP', 'Design system']
where slug = 'sofa-direct-brand-site' and scope = '{}';
