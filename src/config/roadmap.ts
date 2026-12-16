import type { ModulePlan } from "@/types/admin";

/** Modules whose pages are in the sidebar now and are built in a later phase. */
export const moduleRoadmap = {
  analytics: {
    title: "Analytics",
    description: "Revenue, leads and delivery in charts, with date ranges and exports.",
    phase: "Phase 2",
    icon: "analytics",
    features: [
      "Tabs for Overview, Leads, Revenue, Projects and SEO",
      "Leads over time and the conversion funnel from New to Won",
      "Revenue by month and by service, project status and client growth",
      "Last 7, 30 or 90 days or a custom range, exported as CSV or PDF",
    ],
    meanwhile: { label: "Open the leads pipeline", href: "/admin/leads" },
  },
  proposals: {
    title: "Proposals",
    description: "Priced proposals for leads and clients, shared by a private link.",
    phase: "Phase 2",
    icon: "proposals",
    features: [
      "Builder with services, quantities, prices, discount, tax, notes and terms",
      "Numbered automatically, with totals worked out as you type",
      "A private link where the client views, accepts or declines; the status follows",
      "PDF download and email sending, linked back to the lead or client",
    ],
  },
  invoices: {
    title: "Invoices and payments",
    description: "Invoices from draft to paid, with partial payments and reminders.",
    phase: "Phase 2",
    icon: "invoices",
    features: [
      "Sequential invoice numbers, line items, tax and discount",
      "Draft, Sent, Paid, Overdue and Cancelled, with overdue spotted automatically",
      "Part and full payments with a payment history",
      "PDF download, email sending and reminder emails; revenue on the dashboard",
    ],
  },
  projects: {
    title: "Active projects",
    description: "Every client project with its team, budget, deadline and progress.",
    phase: "Phase 3",
    icon: "projects",
    features: [
      "Planning, In progress, Review, Delivered and On hold",
      "Progress worked out from tasks and milestones",
      "A project page with its tasks, deliverables, files, activity and budget used",
    ],
  },
  tasks: {
    title: "Tasks",
    description: "A board and a list of everything the team is working on.",
    phase: "Phase 3",
    icon: "tasks",
    features: [
      "Backlog, To do, In progress, Review and Done, with drag and drop",
      "Assignee, priority, due date, labels, checklist and attachments",
      "Filters by project, person, priority and due date; overdue tasks stand out",
    ],
  },
  deliverables: {
    title: "Deliverables",
    description: "What each project hands over, with versions and client sign-off.",
    phase: "Phase 3",
    icon: "deliverables",
    features: [
      "Pending, In progress, Submitted and Approved",
      "File uploads with a version history",
      "Choose what the client can see",
    ],
  },
  faqs: {
    title: "FAQs",
    description: "Questions and answers for pages and services, in the order you choose.",
    phase: "Phase 4",
    icon: "faqs",
    features: ["Question, answer, category and publish switch", "Drag to reorder", "Link each FAQ to the pages and services it belongs on"],
  },
  hiringPipeline: {
    title: "Hiring pipeline",
    description: "The full hiring board with bulk moves and stage emails.",
    phase: "Phase 4",
    icon: "pipeline",
    features: ["Move several applicants at once", "Email templates for each stage", "Stage history per applicant"],
    meanwhile: { label: "Open the applicant board", href: "/admin/applications" },
  },
  messages: {
    title: "Client messages",
    description: "One conversation per client, with internal notes beside it.",
    phase: "Phase 4",
    icon: "messages",
    features: ["Unread counts and the latest message per client", "Replies with attachments and private notes", "Mark read or unread, and archive"],
  },
  newsletter: {
    title: "Newsletter",
    description: "Subscribers and the emails you send them.",
    phase: "Phase 5",
    icon: "newsletter",
    features: ["Subscribers with source and status, CSV import and export", "Write, schedule and send to a segment", "Sent, opened, clicked and bounced"],
  },
  campaigns: {
    title: "Campaigns",
    description: "Marketing campaigns, their budgets and the leads they bring in.",
    phase: "Phase 5",
    icon: "campaigns",
    features: ["Channel, dates, budget and status", "Leads linked by source or UTM tags", "Return on spend at a glance"],
  },
  integrations: {
    title: "Integrations",
    description: "Connect email, payments, analytics, storage and Slack.",
    phase: "Phase 5",
    icon: "integrations",
    features: [
      "Resend or SendGrid, Stripe or PayPal, GA4, Search Console, S3 or Cloudinary, Slack or a webhook",
      "Connection status with keys shown masked",
      "Test a connection before you rely on it",
    ],
  },
} satisfies Record<string, ModulePlan>;
