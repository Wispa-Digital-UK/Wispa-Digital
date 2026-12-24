import type { QuickAddItem } from "@/types/admin";

/** The top bar's "+" menu. Items marked `soon` arrive with a later phase and show greyed out until then. */
export const quickAddItems: QuickAddItem[] = [
  { label: "Add lead", href: "/admin/leads/new", icon: "leads", permission: "leads:create" },
  { label: "Add client", href: "/admin/clients/new", icon: "clients", permission: "clients:create" },
  { label: "Start project", href: "/admin/projects/new", icon: "projects", permission: "projects:create" },
  { label: "Write post", href: "/admin/blog/new", icon: "blog", permission: "content:create" },
  { label: "Post job", href: "/admin/hiring/jobs/new", icon: "careers", permission: "jobs:create" },
];
