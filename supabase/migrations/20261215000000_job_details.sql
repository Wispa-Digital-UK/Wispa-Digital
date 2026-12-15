-- A job's own page lists what the role involves, what helps, and what we offer, beside its requirements.

alter table job_openings
  add column if not exists responsibilities text[] not null default '{}',
  add column if not exists nice_to_have text[] not null default '{}',
  add column if not exists benefits text[] not null default '{}';

update job_openings
set responsibilities = array[
      'Lead front-end builds from kickoff to launch',
      'Work closely with designers on interaction and motion details',
      'Keep every page fast and accessible, measured on each release',
      'Review code and mentor other engineers'
    ],
    nice_to_have = array['Shopify theme or Hydrogen experience', 'GSAP or other animation work', 'Experience with headless CMSs'],
    benefits = array['Remote-first across the UK', '£1,000 yearly learning budget', 'Private health cover', '25 days holiday plus bank holidays']
where slug = 'senior-frontend-engineer' and responsibilities = '{}';

update job_openings
set responsibilities = array[
      'Run discovery and user research with clients',
      'Design flows, prototypes and polished UI',
      'Maintain client design systems in Figma',
      'Work with engineers through build and launch'
    ],
    nice_to_have = array['Motion design skills', 'E-commerce or Shopify experience', 'Basic HTML and CSS'],
    benefits = array['Hybrid working from our UK studio', '£1,000 yearly learning budget', 'Private health cover', '25 days holiday plus bank holidays']
where slug = 'product-designer' and responsibilities = '{}';
