import type { SeedPortalClient } from "@/types/config";

/**
 * Two demo clients with portal logins, for testing the client portal and that one client never sees the other.
 * Each has projects (with milestones and a team), deliverables, invoices, a message thread and shared documents;
 * anything marked INTERNAL or CLIENT B ONLY is there to prove it never shows to the wrong person.
 * Seeded by `npm run db:seed` when SEED_PORTAL_PASSWORD is set, and only if a client with that email isn't there yet.
 * DRAFT: demo data.
 */
export const seedPortalClients: SeedPortalClient[] = [
  {
    name: "Alex Carter",
    company: "Client A Ltd",
    email: "accounts@client-a.example.com",
    login: { name: "Alex Carter", email: "clienta@example.com" },
    projects: [
      {
        name: "Website redesign",
        summary: "A new marketing site: fresh design, faster pages and a CMS the team can edit.",
        status: "active",
        progress: 65,
        startedDaysAgo: 40,
        dueInDays: 5,
        budget: 18000,
        internalNotes: "INTERNAL: margin is thin on this one, keep design rounds to two.",
        clientVisible: true,
        deliverables: [
          { title: "Sitemap and wireframes", description: "Page structure and layouts for every template.", status: "approved", dueInDays: -25, submittedDaysAgo: 28, approvedDaysAgo: 26 },
          {
            title: "Homepage design",
            description: "Desktop and mobile designs for the homepage.",
            status: "awaiting_approval",
            dueInDays: 3,
            submittedDaysAgo: 1,
            approvedDaysAgo: null,
            file: { name: "homepage-design-notes.txt", text: "Homepage design, round 1.\n\nDesktop and mobile layouts, with the new hero and case study strip.\n" },
          },
          { title: "Inner page designs", description: null, status: "in_progress", dueInDays: 12, submittedDaysAgo: null, approvedDaysAgo: null },
        ],
        milestones: [
          { title: "Discovery and sitemap", dueInDays: -30, doneDaysAgo: 28 },
          { title: "Design", dueInDays: 5, doneDaysAgo: null },
          { title: "Build and content", dueInDays: 30, doneDaysAgo: null },
          { title: "Launch", dueInDays: 45, doneDaysAgo: null },
        ],
        teamRole: "Project lead",
        tasks: [
          {
            title: "Homepage hero copy",
            status: "in_progress",
            priority: "high",
            dueInDays: -2,
            labels: ["copy"],
            checklist: [
              { text: "Draft three headlines", done: true },
              { text: "Agree tone with the client", done: false },
            ],
          },
          { title: "Inner page designs", status: "todo", priority: "medium", dueInDays: 12, labels: ["design"], checklist: [] },
          { title: "Set up the CMS content models", status: "backlog", priority: "medium", dueInDays: null, labels: ["build"], checklist: [] },
          { title: "Review homepage design round 1", status: "review", priority: "urgent", dueInDays: 1, labels: ["design"], checklist: [] },
          { title: "Sitemap sign-off", status: "done", priority: "low", dueInDays: -26, labels: [], checklist: [] },
        ],
        meetings: [
          { title: "Kickoff", inDays: -38, minutes: 60, status: "completed", notes: "Agreed the sitemap, the two design rounds and the launch window." },
          { title: "Homepage design review", inDays: 2, minutes: 45, status: "scheduled", notes: null },
        ],
      },
      {
        name: "SEO audit",
        summary: "A technical and content audit with a prioritised fix list.",
        status: "completed",
        progress: 100,
        startedDaysAgo: 90,
        dueInDays: -60,
        budget: 2500,
        internalNotes: "INTERNAL: upsell the content retainer next quarter.",
        clientVisible: true,
        deliverables: [{ title: "Audit report", description: "Findings and the fix list.", status: "approved", dueInDays: -62, submittedDaysAgo: 64, approvedDaysAgo: 61 }],
        milestones: [
          { title: "Crawl and analysis", dueInDays: -70, doneDaysAgo: 72 },
          { title: "Report and fix list", dueInDays: -62, doneDaysAgo: 64 },
        ],
        teamRole: "SEO lead",
        tasks: [],
        meetings: [{ title: "Audit walkthrough", inDays: -63, minutes: 30, status: "completed", notes: null }],
      },
      {
        name: "Internal estimate: app idea",
        summary: "Not shared with the client yet.",
        status: "planning",
        progress: 0,
        startedDaysAgo: 2,
        dueInDays: null,
        budget: 40000,
        internalNotes: "INTERNAL: hidden from the portal (client_visible is false).",
        clientVisible: false,
        deliverables: [],
        milestones: [{ title: "INTERNAL: scope the estimate", dueInDays: 10, doneDaysAgo: null }],
        teamRole: "Estimator",
        tasks: [{ title: "Rough estimate for the app", status: "todo", priority: "low", dueInDays: 10, labels: ["estimate"], checklist: [] }],
        meetings: [],
      },
    ],
    invoices: [
      { project: "Website redesign", description: "Website redesign (deposit)", amount: 9000, issuedDaysAgo: 40, dueInDays: -26, paid: 1 },
      { project: "SEO audit", description: "SEO audit", amount: 2500, issuedDaysAgo: 30, dueInDays: -9, paid: 0 },
    ],
    threads: [
      {
        subject: "Homepage hero image",
        project: "Website redesign",
        messages: [
          { from: "client", body: "Could we try a warmer photo in the homepage hero? The current one feels a bit cold.", daysAgo: 3 },
          { from: "internal", body: "INTERNAL: they've asked for this twice. Check the photo budget before promising a shoot.", daysAgo: 2 },
          { from: "staff", body: "Good call. We'll send two warmer options with the next design round, by Friday.", daysAgo: 1 },
        ],
      },
    ],
    documents: [
      {
        title: "Signed statement of work",
        category: "contract",
        file: { name: "statement-of-work.txt", text: "Statement of work: website redesign for Client A Ltd.\n" },
        clientVisible: true,
      },
      {
        title: "INTERNAL: pricing workings",
        category: "other",
        file: { name: "pricing-workings.txt", text: "INTERNAL: margins and day rates. Never shared with the client.\n" },
        clientVisible: false,
      },
    ],
  },
  {
    name: "Bea Lin",
    company: "Client B Ltd",
    email: "accounts@client-b.example.com",
    login: { name: "Bea Lin", email: "clientb@example.com" },
    projects: [
      {
        name: "Shopify store build",
        summary: "A Shopify store with a custom theme and product filters.",
        status: "active",
        progress: 30,
        startedDaysAgo: 14,
        dueInDays: 45,
        budget: 12000,
        internalNotes: "INTERNAL: client B only. Client A must never see this.",
        clientVisible: true,
        deliverables: [
          { title: "Theme design", description: "Product, collection and cart pages.", status: "changes_requested", dueInDays: 10, submittedDaysAgo: 4, approvedDaysAgo: null },
        ],
        milestones: [
          { title: "Theme design", dueInDays: 10, doneDaysAgo: null },
          { title: "Store build", dueInDays: 35, doneDaysAgo: null },
        ],
        teamRole: "Shopify developer",
        tasks: [
          { title: "Rework the theme after feedback", status: "in_progress", priority: "high", dueInDays: 6, labels: ["design"], checklist: [] },
          { title: "Product filter app shortlist", status: "todo", priority: "medium", dueInDays: 9, labels: ["build"], checklist: [] },
        ],
        meetings: [{ title: "Theme feedback call", inDays: 1, minutes: 30, status: "scheduled", notes: "Go through the changes asked for on the theme design." }],
      },
    ],
    invoices: [{ project: "Shopify store build", description: "Shopify store build (deposit)", amount: 6000, issuedDaysAgo: 14, dueInDays: 16, paid: 0.5 }],
    threads: [
      {
        subject: "Product filters",
        project: "Shopify store build",
        messages: [{ from: "staff", body: "CLIENT B ONLY: which filters matter most to your customers: size, colour or price?", daysAgo: 2 }],
      },
    ],
    documents: [
      {
        title: "CLIENT B ONLY: store brief",
        category: "brief",
        file: { name: "store-brief.txt", text: "Client B store brief. Client A must never see this.\n" },
        clientVisible: true,
      },
    ],
  },
];
