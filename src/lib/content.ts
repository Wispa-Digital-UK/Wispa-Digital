/* All copy in one place. Text marked DRAFT is carried over from the design
   package and should be confirmed by Wispa before launch. */

export const nav = [
  { href: '/services', label: 'Services' },
  { href: '/case-studies', label: 'Case studies' },
  { href: '/about', label: 'About' },
  { href: '/careers', label: 'Careers' },
  { href: '/contact', label: 'Contact' },
];

export const clients = ['Furniture Instore', 'Sofa Direct', 'Interior Shop Fitter', 'Coventry MOT Centre'];

/* Departments, as the hero sculpture presents them. Index 0 of the sculpture is the Wispa signal. */
export const departments = [
  { name: 'Design', text: 'Social media, product, video and AI-assisted creative.' },
  { name: 'Development', text: 'Custom builds and Shopify commerce.' },
  { name: 'Content', text: 'Copy, campaigns and always-on content.' },
  { name: 'SEO', text: 'Technical, content and local search.' },
  { name: 'AI', text: 'Agents, automation and creative AI.' },
];

export const services = [
  { code: '01', word: 'Clarity', title: 'Strategy & transformation', text: 'Define the opportunity, align the business and create a direction people can act on.', items: ['Digital strategy', 'Research & insight', 'Service design', 'Innovation roadmaps', 'Product strategy'] },
  { code: '02', word: 'Distinction', title: 'Brand & creative systems', text: 'Build a brand people recognise, remember and choose, then make it work everywhere.', items: ['Positioning', 'Visual identity', 'Campaign platforms', 'Content direction', 'Design systems'] },
  { code: '03', word: 'Experience', title: 'Web, product & commerce', text: 'Turn customer intent into clear, useful and high-performing digital journeys.', items: ['UX & UI design', 'Web experiences', 'Shopify commerce', 'Product design', 'CRO programmes'] },
  { code: '04', word: 'Momentum', title: 'Content, campaigns & growth', text: 'Create an always-on creative engine that builds relevance and commercial momentum.', items: ['Social content', 'Motion & video', 'Performance creative', 'SEO content', 'Lifecycle campaigns'] },
  { code: '05', word: 'Scale', title: 'Engineering & platforms', text: 'Ship fast, maintainable technology that supports the experience and keeps evolving.', items: ['Frontend engineering', 'Headless platforms', 'Commerce builds', 'Design system delivery', 'Technical optimisation'] },
];

export const ai = [
  { key: 'strategy', short: 'AI strategy', title: 'AI strategy & opportunity mapping', text: 'Find where AI genuinely improves the customer experience, creative capability or operating model, before investing in technology.', items: ['Readiness and workflow audits', 'Use-case prioritisation', 'Adoption and governance roadmaps'] },
  { key: 'agents', short: 'Agents', title: 'Custom agents & copilots', text: 'Design useful assistants with clear behaviour, relevant knowledge and the right level of human control.', items: ['Customer and team agents', 'Conversation and behaviour design', 'Evaluation and guardrails'] },
  { key: 'creative', short: 'Creative AI', title: 'Creative AI production systems', text: 'Build governed workflows that increase creative range and production speed without losing brand or product fidelity.', items: ['Image and video pipelines', 'Prompt and style systems', 'Human-in-the-loop quality control'] },
  { key: 'automation', short: 'Automation', title: 'Workflow automation', text: 'Connect fragmented tasks, approvals and information into faster, more dependable ways of working.', items: ['Process and tool mapping', 'Multi-step automations', 'Monitoring and exception handling'] },
  { key: 'knowledge', short: 'Knowledge', title: 'Knowledge & RAG systems', text: 'Make the organisation’s knowledge easier to find, trust and use across teams and customer experiences.', items: ['Knowledge architecture', 'Retrieval systems', 'Permissions and source traceability'] },
  { key: 'prototypes', short: 'Prototypes', title: 'Rapid AI prototyping', text: 'Move from a high-potential idea to something tangible enough to test, learn from and fund with confidence.', items: ['Experience prototypes', 'Technical proof of concept', 'Pilot roadmap and success criteria'] },
];

export const cases = [
  { client: 'Furniture Instore', kind: 'Ongoing partnership', title: 'Turning a large product catalogue into a connected commerce and content system.', text: 'Wispa works across ecommerce experience, product storytelling, campaign systems and AI-enabled asset production, keeping a complex retail brand clear, consistent and commercially useful.', items: ['Commerce UX & CRO', 'Campaign creative', 'AI product imagery', 'Content operations'], cta: 'Discuss a commerce transformation', art: 'fis' as const },
  { client: 'Sofa Direct', kind: 'Brand & digital experience', title: 'Rebuilding a value-led sofa brand around confidence, clarity and conversion.', text: 'A connected redesign spanning the visual system, homepage, collection journeys, product detail experience, modular-sofa configuration and developer-ready foundations.', items: ['Brand evolution', 'UX & conversion', 'Modular PDP', 'Design system'], cta: 'Discuss a digital redesign', art: 'sd' as const },
  { client: 'Wispa AI Production Studio', kind: 'Internal capability', title: 'Turning product information into a repeatable, on-brand creative engine.', text: 'Wispa’s AI production workflows connect product data, brand rules, creative direction, image and video generation, review and delivery, without sacrificing fidelity.', items: ['Creative AI direction', 'Prompt systems', 'Workflow automation', 'Quality governance'], cta: 'Build an AI content engine', art: 'engine' as const },
];

export const deliverables = [
  { title: 'Brand systems', text: 'Positioning, identity, voice and practical guidelines built for the real world.', icon: 'brand' },
  { title: 'Web experiences', text: 'Distinctive, responsive websites designed around a clear commercial journey.', icon: 'web' },
  { title: 'Commerce platforms', text: 'Product discovery, PDPs, configurators and checkout journeys that reduce friction.', icon: 'commerce' },
  { title: 'Campaign worlds', text: 'Big ideas and modular creative systems for paid, owned and social channels.', icon: 'campaign' },
  { title: 'AI products', text: 'Agents, copilots, knowledge tools and generative experiences people can trust.', icon: 'ai' },
  { title: 'Content engines', text: 'Repeatable systems for producing relevant, on-brand content at useful speed.', icon: 'content' },
] as const;

export const steps = [
  { title: 'Frame', time: '01–02 weeks', text: 'Find the real problem behind the brief. Align on the customer, commercial outcome, constraints and signals of success.', items: ['Stakeholder alignment', 'Research synthesis', 'Opportunity definition'] },
  { title: 'Explore', time: '01–03 weeks', text: 'Make multiple strategic and creative directions tangible enough to compare, test and improve.', items: ['Concept territories', 'Rapid prototypes', 'Customer validation'] },
  { title: 'Build', time: '04–12 weeks', text: 'Bring brand, experience, content and technology together in one integrated delivery rhythm.', items: ['Design & content', 'Engineering', 'Quality assurance'] },
  { title: 'Evolve', time: 'Ongoing', text: 'Launch, observe reality and turn what we learn into the next cycle of advantage.', items: ['Measurement', 'Optimisation', 'Capability transfer'] },
];

export const principles = ['Clear thinking before decoration', 'Real work, visible early', 'Technology in the creative conversation', 'Capability that stays with your team'];

/* Wispa's Shopify speciality: the theme and the app, built by one team as one system. */
export const shopify = [
  {
    key: 'theme', tab: 'Theme', kicker: 'Custom Shopify themes', title: 'Storefronts built from scratch, not bent from templates.',
    text: 'Online Store 2.0 themes designed around your products and written in clean, documented Liquid, so your team can change any page without breaking the brand.',
    items: ['Bespoke theme design and build', 'Sections and blocks your team can edit', 'Speed and Core Web Vitals', 'Collection, product and configurator pages', 'Theme rebuilds and migrations'],
    stack: ['Liquid', 'Online Store 2.0', 'Metafields', 'Accessibility'], cta: 'Plan a custom theme',
  },
  {
    key: 'app', tab: 'App', kicker: 'Custom Shopify apps', title: 'Apps that do what off-the-shelf plugins can’t.',
    text: 'Private and public apps, theme app extensions and checkout extensions, built around the way your store actually runs rather than the way a plugin assumes it does.',
    items: ['Custom and private apps', 'Theme app extensions', 'Checkout extensions and Shopify Functions', 'ERP, PIM and inventory integrations', 'Admin tools and automations'],
    stack: ['Admin GraphQL API', 'Polaris', 'Webhooks', 'Functions'], cta: 'Scope a custom app',
  },
  {
    key: 'both', tab: 'Together', kicker: 'Theme + app, one team', title: 'The storefront and the engine, designed as one system.',
    text: 'Because one team builds both, your app’s features arrive in the theme as native blocks, the data model is shared, and nothing feels bolted on.',
    items: ['One design system across theme and app', 'App blocks that feel native to the theme', 'Shared data model and metafields', 'One roadmap and one point of contact'],
    stack: ['Theme', 'App', 'One release plan'], cta: 'Talk about a full build',
  },
];

/* DRAFT PRICES: placeholders for layout only. Wispa must confirm every figure before launch. */
export const pricing = {
  build: [
    { name: 'Shopify theme', text: 'A custom Online Store 2.0 theme, designed and built around your catalogue.', price: '4,500', unit: 'one-off', items: ['Discovery and UX', 'Custom design system', 'Editable sections and blocks', 'Speed and accessibility pass', 'Launch support'] },
    { name: 'Theme + app', text: 'The storefront and a custom app, built together as one system.', price: '9,500', unit: 'one-off', featured: true, tag: 'Our speciality', items: ['Everything in Shopify theme', 'Custom app and admin tools', 'Theme app blocks', 'Integrations (ERP, PIM, stock)', 'One roadmap and team'] },
    { name: 'Shopify app', text: 'A custom or private app for the workflow plugins can’t handle.', price: '6,000', unit: 'one-off', items: ['Workflow and data mapping', 'Custom or private app', 'Admin UI in Polaris', 'Webhooks and integrations', 'Documentation and handover'] },
  ],
  monthly: [
    { name: 'Growth', text: 'Search and content that compound, month after month.', price: '1,200', unit: 'per month', items: ['Technical and local SEO', 'Content plan and production', 'Monthly reporting', 'Store health checks', 'Rolling monthly'] },
    { name: 'Studio', text: 'Design, content, SEO and Shopify development on tap.', price: '2,800', unit: 'per month', featured: true, tag: 'Best balance', items: ['Everything in Growth', 'Shopify development hours', 'Social and product creative', 'CRO experiments', 'Dedicated lead'] },
    { name: 'Embedded', text: 'A senior multidisciplinary team working as part of yours.', price: '5,500', unit: 'per month', items: ['Everything in Studio', 'Design, dev, content, SEO and AI', 'AI content workflows', 'Weekly planning', 'Quarterly strategy'] },
  ],
};

export const engagements = [
  { tag: 'Focused', title: 'Strategy sprint', text: 'Resolve a high-value question, align the team and leave with a tangible direction.', items: ['2–4 weeks', 'Senior core team', 'Decision-ready output'], cta: 'Bring us the question' },
  { tag: 'End-to-end', title: 'Flagship build', text: 'Strategy through launch for a defining brand, platform, product or commerce experience.', items: ['8–20 weeks', 'Integrated delivery', 'Launch-ready system'], cta: 'Build something defining', featured: true },
  { tag: 'Ongoing', title: 'Embedded studio', text: 'A multidisciplinary Wispa team extending your internal capability month after month.', items: ['Flexible monthly model', 'Dedicated senior team', 'Continuous improvement'], cta: 'Extend your team' },
];

export const faqs = [
  { q: 'What kind of projects are the best fit?', a: 'Projects where strategy, experience and delivery need to connect: a brand and website transformation, a commerce redesign, a new digital product, an AI opportunity or an ongoing creative and growth partnership.' },
  { q: 'Can Wispa work with our internal team?', a: 'Yes. We can lead the full engagement, fill specific capability gaps or operate as an embedded senior studio alongside your marketing, product and technology teams.' },
  { q: 'Do you design and develop?', a: 'Yes. Strategy, design, content and engineering work together from the beginning. That protects the idea through delivery and produces a system that is considered, documented and buildable.' },
  { q: 'Where does AI fit into a typical engagement?', a: 'Only where it creates genuine leverage: an agent in the customer journey, a knowledge tool, workflow automation or a governed content-production system.' },
  { q: 'How quickly can we start?', a: 'For the right brief, we can usually begin with a focused discovery or strategy sprint, then shape the wider engagement once the direction and team are clear.' },
];

/* ───────── Inner pages ───────── */

/* Services page: the five departments as the user described them. Descriptions are service copy, not claims. */
export const departmentsDetail = [
  { key: 'design', n: '01', name: 'Design', line: 'Social, product, video and AI-assisted creative.', text: 'Visual systems and creative that make a brand recognisable everywhere it shows up, from a product page to a ten-second story.', items: ['Social media creative', 'Product imagery and lifestyle scenes', 'Video and motion', 'AI-assisted creative', 'Brand and design systems'] },
  { key: 'development', n: '02', name: 'Development', line: 'Custom builds and Shopify commerce.', text: 'Fast, maintainable websites and stores, built from scratch or on Shopify, with the integrations a real business runs on.', items: ['Custom Shopify themes', 'Custom Shopify apps', 'Custom websites and web apps', 'Integrations and automations', 'Performance and accessibility'] },
  { key: 'content', n: '03', name: 'Content', line: 'Copy, campaigns and always-on content.', text: 'Words and campaigns that give people a reason to choose you, planned as a system so there is always something worth publishing.', items: ['Website and product copy', 'Campaign concepts', 'Content calendars', 'Email and lifecycle', 'Editorial and blog'] },
  { key: 'seo', n: '04', name: 'SEO', line: 'Technical, content and local search.', text: 'Search work that compounds: a site search engines can read, content people are looking for, and local visibility where it matters.', items: ['Technical SEO audits', 'Site structure and schema', 'Content and keyword strategy', 'Local SEO', 'Reporting'] },
  { key: 'ai', n: '05', name: 'AI', line: 'Agents, automation and creative AI.', text: 'Applied AI where it creates real leverage: assistants with clear behaviour, workflows that remove busywork and governed creative production.', items: ['Custom agents and copilots', 'Workflow automation', 'Creative AI pipelines', 'Knowledge and RAG systems', 'Rapid AI prototypes'] },
];

/* Case studies page. Only facts already in this file or in the client's own design files. */
export const caseStudies = [
  { id: 'furniture-instore', client: 'Furniture Instore', kind: 'Ongoing partnership', art: 'fis' as const, title: 'Turning a large product catalogue into a connected commerce and content system.', text: 'Wispa works across ecommerce experience, product storytelling, campaign systems and AI-enabled asset production, keeping a complex retail brand clear, consistent and commercially useful.', scope: ['Commerce UX & CRO', 'Campaign creative', 'AI product imagery', 'Content operations'], disciplines: ['Design', 'Development', 'Content', 'AI'] },
  { id: 'sofa-direct', client: 'Sofa Direct', kind: 'Brand & digital experience', art: 'sd' as const, title: 'Rebuilding a value-led sofa brand around confidence, clarity and conversion.', text: 'A connected redesign spanning the visual system, homepage, collection journeys, product detail experience, modular-sofa configuration and developer-ready foundations.', scope: ['Brand evolution', 'UX & conversion', 'Modular PDP', 'Design system'], disciplines: ['Design', 'Development'] },
  { id: 'interior-shop-fitters', client: 'Interior Shop Fitters', kind: 'Website & social design', art: 'isf' as const, title: 'A commercial fit-out brand, designed like a fit-out drawing.', text: 'A complete website and social system in a “site-spec brutalism” language: ink rules on a hard grid, hi-vis orange and spec-sheet labels. A long-form homepage, fifteen inner pages, three hero directions and Instagram templates in four directions.', scope: ['Design system', 'Homepage + 15 inner pages', 'Before / after compare', 'Social templates'], disciplines: ['Design', 'Content'] },
  { id: 'ai-production-studio', client: 'Wispa AI Production Studio', kind: 'Internal capability', art: 'engine' as const, title: 'Turning product information into a repeatable, on-brand creative engine.', text: 'Wispa’s AI production workflows connect product data, brand rules, creative direction, image and video generation, review and delivery, without sacrificing fidelity.', scope: ['Creative AI direction', 'Prompt systems', 'Workflow automation', 'Quality governance'], disciplines: ['AI', 'Design'] },
];

/* DRAFT: careers copy. No open roles are claimed; confirm the hiring process before launch. */
export const careers = {
  disciplines: [
    { name: 'Design', roles: 'Social, product and motion designers' },
    { name: 'Development', roles: 'Shopify and front-end developers' },
    { name: 'Content', roles: 'Writers and content strategists' },
    { name: 'SEO', roles: 'Technical and content SEO specialists' },
    { name: 'AI', roles: 'AI engineers and creative technologists' },
  ],
  steps: [
    { t: 'Send your work', d: 'A portfolio, a repo, a few pieces you are proud of and a note on what you want to do next.' },
    { t: 'A conversation', d: 'We talk through your work, how you think and the kind of problems you enjoy.' },
    { t: 'Meet the team', d: 'You meet the people you would work with day to day.' },
    { t: 'Decision', d: 'A clear yes or no, with honest feedback either way.' },
  ],
};

export const contactOptions = {
  needs: ['Shopify theme', 'Shopify app', 'Website', 'Design', 'Content', 'SEO', 'AI', 'Not sure yet'],
  timing: ['As soon as possible', 'In 1–3 months', 'In 3+ months', 'Just exploring'],
};
