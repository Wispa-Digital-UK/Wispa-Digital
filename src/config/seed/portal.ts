import type { SeedPortalClient } from "@/types/config";

/**
 * Two demo clients with portal logins, for testing the client portal and that one client never sees the other.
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
          { title: "Homepage design", description: "Desktop and mobile designs for the homepage.", status: "awaiting_approval", dueInDays: 3, submittedDaysAgo: 1, approvedDaysAgo: null },
          { title: "Inner page designs", description: null, status: "in_progress", dueInDays: 12, submittedDaysAgo: null, approvedDaysAgo: null },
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
      },
    ],
    invoices: [
      { description: "Website redesign (deposit)", amount: 9000, issuedDaysAgo: 40, dueInDays: -26, paid: 1 },
      { description: "SEO audit", amount: 2500, issuedDaysAgo: 30, dueInDays: -9, paid: 0 },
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
      },
    ],
    invoices: [{ description: "Shopify store build (deposit)", amount: 6000, issuedDaysAgo: 14, dueInDays: 16, paid: 0.5 }],
  },
];
