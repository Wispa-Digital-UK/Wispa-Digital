/** The lists a job opening carries, in the order its page shows them. The admin form and details use the same titles. */
export const jobLists = [
  { key: "responsibilities", title: "Key responsibilities", hint: "e.g. Lead front-end builds from kickoff to launch" },
  { key: "requirements", title: "Requirements & qualifications", hint: "e.g. 3+ years with React and TypeScript" },
  { key: "niceToHave", title: "Nice to have", hint: "e.g. Shopify theme experience" },
  { key: "benefits", title: "What we offer", hint: "e.g. £1,000 yearly learning budget" },
] as const;

/** What happens after someone applies, shown beside the general form and on each job's page. */
export const hiringSteps = [
  "We read every application within a week.",
  "If there’s a fit, a 30-minute call with the team lead.",
  "A short, paid task or a portfolio walk-through.",
  "Meet the team, then an offer.",
] as const;
