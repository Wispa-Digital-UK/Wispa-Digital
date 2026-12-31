import type { AdminRole, EditableRole, Permission, PermissionAction, PermissionModule, PermissionModuleConfig } from "@/types/auth";

const ALL: readonly PermissionAction[] = ["view", "create", "edit", "delete", "publish", "export"];
const CRUD: readonly PermissionAction[] = ["view", "create", "edit", "delete"];
const CRUD_EXPORT: readonly PermissionAction[] = ["view", "create", "edit", "delete", "export"];

/** Every module in the permission matrix, in sidebar order, with the actions it has. */
export const permissionModules: Record<PermissionModule, PermissionModuleConfig> = {
  analytics: { label: "Analytics", group: "Overview", actions: ["view", "export"] },
  leads: { label: "Leads pipeline", group: "Sales / CRM", actions: CRUD_EXPORT },
  clients: { label: "Clients", group: "Sales / CRM", actions: CRUD_EXPORT },
  proposals: { label: "Proposals", group: "Sales / CRM", actions: ALL },
  invoices: { label: "Invoices and payments", group: "Sales / CRM", actions: ALL },
  projects: { label: "Projects", group: "Projects", actions: CRUD_EXPORT },
  tasks: { label: "Tasks", group: "Projects", actions: CRUD },
  deliverables: { label: "Deliverables", group: "Projects", actions: ["view", "create", "edit", "delete", "publish"] },
  content: { label: "Pages, services, case studies, blog, testimonials, technologies, FAQs", group: "Content", actions: ["view", "create", "edit", "delete", "publish"] },
  team: { label: "Team", group: "Content", actions: ["view", "create", "edit", "delete", "publish"] },
  media: { label: "Media library", group: "Content", actions: CRUD },
  jobs: { label: "Job openings and departments", group: "People", actions: ["view", "create", "edit", "delete", "publish"] },
  applicants: { label: "Applicants (decide: select, reject, offers)", group: "People", actions: ["view", "edit", "decide", "export"] },
  interviews: { label: "Interviews (interviewers always see their own)", group: "People", actions: ["view", "create", "edit"] },
  hrdocs: { label: "HR documents", group: "People", actions: CRUD },
  enquiries: { label: "Enquiries", group: "Inbox", actions: CRUD_EXPORT },
  messages: { label: "Project inbox (client messages)", group: "Projects", actions: CRUD },
  seo: { label: "SEO", group: "Growth", actions: CRUD },
  newsletter: { label: "Newsletter", group: "Growth", actions: ALL },
  campaigns: { label: "Campaigns", group: "Growth", actions: CRUD_EXPORT },
  users: { label: "Users and roles", group: "System", actions: CRUD },
  activity: { label: "Activity log", group: "System", actions: ["view", "delete", "export"] },
  integrations: { label: "Integrations", group: "System", actions: ["view", "edit"] },
  settings: { label: "Site settings", group: "System", actions: ["view", "edit"] },
};

export const permissionActionLabels: Record<PermissionAction, string> = {
  view: "View",
  create: "Create",
  edit: "Edit",
  delete: "Delete",
  publish: "Publish",
  decide: "Decide",
  export: "Export",
};

/**
 * Modules taken out of the admin and the portal. Their tables and code stay, but no role (admin included) is granted
 * them, so every screen, button and service guarded by them is closed. Take a module off this list to bring it back.
 */
export const retiredModules: readonly PermissionModule[] = ["proposals", "invoices"];

/** The modules in use, in matrix order. */
export const activeModules = (Object.keys(permissionModules) as PermissionModule[]).filter((module) => !retiredModules.includes(module));

/** Every action a module has, e.g. all of "leads". */
export const grantsFor = (...modules: PermissionModule[]): Permission[] =>
  modules.flatMap((module) => permissionModules[module].actions.map((action) => `${module}:${action}` as const));

/** Every permission in use: what the admin role always has. */
export const allPermissions: Permission[] = grantsFor(...activeModules);

/** What each editable role can do until an admin changes it on the Users page. */
export const defaultGrants: Record<EditableRole, Permission[]> = {
  manager: [
    ...grantsFor(
      "analytics",
      "leads",
      "clients",
      "projects",
      "tasks",
      "deliverables",
      "content",
      "team",
      "media",
      "enquiries",
      "messages",
      "seo",
      "newsletter",
      "campaigns",
    ),
    "activity:view",
  ],
  hr: grantsFor("jobs", "applicants", "interviews", "hrdocs", "team"),
  editor: grantsFor("content", "media"),
  seo: grantsFor("seo", "newsletter", "campaigns"),
};

/** Each role's name as people read it ("HR", not "Hr"). */
export const roleLabels: Record<AdminRole, string> = {
  admin: "Admin",
  manager: "Manager",
  hr: "HR",
  editor: "Editor",
  seo: "SEO",
};

/** What each role is for, in a few words, for the Users page and the account menu. */
export const roleSummaries: Record<AdminRole, string> = {
  admin: "everything, including users, integrations and site settings",
  manager: "sales, projects, inbox, content, growth and analytics",
  hr: "hiring and the team page",
  editor: "pages, content, blog and media",
  seo: "SEO, newsletter and campaigns",
};
