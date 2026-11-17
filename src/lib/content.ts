/* All copy in one place. Text marked DRAFT is carried over from the design
   package and should be confirmed by Wispa before launch. */

export const nav = [
  { href: '#services', label: 'Capabilities' },
  { href: '#ai', label: 'AI services' },
  { href: '#work', label: 'Work' },
  { href: '#approach', label: 'Approach' },
  { href: '#studio', label: 'Studio' },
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
