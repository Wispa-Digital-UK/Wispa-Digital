import type { QuickAddItem } from "@/types/admin";

/** The top bar's "+" menu. Items marked `soon` arrive with a later phase and show greyed out until then. */
export const quickAddItems: QuickAddItem[] = [
  { label: "Add lead", href: "/admin/leads/new", icon: "leads", permission: "leads:create" },
  { label: "Add client", href: "/admin/clients/new", icon: "clients", permission: "clients:create" },
  { label: "New proposal", href: "/admin/proposals/new", icon: "proposals", permission: "proposals:create" },
  { label: "Create invoice", href: "/admin/invoices/new", icon: "invoices", permission: "invoices:create" },
  { label: "Create task", href: "/admin/tasks", icon: "tasks", permission: "tasks:create", soon: "Phase 3" },
  { label: "Write post", href: "/admin/blog/new", icon: "blog", permission: "content:create" },
  { label: "Post job", href: "/admin/careers/new", icon: "careers", permission: "careers:create" },
];
