import { FileText, FolderKanban, LayoutDashboard, MessageSquare, PackageCheck, Receipt, ScrollText, UserRound } from "lucide-react";
import type { DeliverableStatus, PortalEventKind, PortalUserStatus, ProjectStatus } from "@/types/models/portal";
import type { PortalNavItem, PortalSection } from "@/types/portal";
import type { BadgeTone } from "@/types/ui";

/** The portal's tabs. Only Overview and Projects are built; the rest open a "coming soon" page for now. */
export const portalNav: PortalNavItem[] = [
  { href: "/portal", label: "Overview", icon: LayoutDashboard },
  { href: "/portal/projects", label: "Projects", icon: FolderKanban },
  { href: "/portal/deliverables", label: "Deliverables", icon: PackageCheck },
  { href: "/portal/invoices", label: "Invoices", icon: Receipt },
  { href: "/portal/proposals", label: "Proposals", icon: ScrollText },
  { href: "/portal/messages", label: "Messages", icon: MessageSquare },
  { href: "/portal/documents", label: "Documents", icon: FileText },
  { href: "/portal/profile", label: "Profile", icon: UserRound },
];

/** The tabs still to come, by their path segment, with what each will hold. */
export const portalSections: Record<string, PortalSection> = {
  deliverables: { title: "Deliverables", description: "Review and approve the work we hand over, and ask for changes." },
  invoices: { title: "Invoices", description: "Every invoice we send you, what's paid and what's still to pay." },
  proposals: { title: "Proposals", description: "Read our proposals and accept or decline them." },
  messages: { title: "Messages", description: "Talk to your project team in one thread." },
  documents: { title: "Documents", description: "Contracts, briefs and files shared with you." },
  profile: { title: "Profile", description: "Your name, email and password." },
};

export const projectStatusLabels: Record<ProjectStatus, string> = {
  planning: "Planning",
  active: "In progress",
  on_hold: "On hold",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const projectStatusTones: Record<ProjectStatus, BadgeTone> = {
  planning: "neutral",
  active: "accent",
  on_hold: "warning",
  completed: "success",
  cancelled: "neutral",
};

export const deliverableStatusLabels: Record<DeliverableStatus, string> = {
  in_progress: "In progress",
  awaiting_approval: "Ready for your review",
  changes_requested: "Changes requested",
  approved: "Approved",
};

export const deliverableStatusTones: Record<DeliverableStatus, BadgeTone> = {
  in_progress: "neutral",
  awaiting_approval: "accent",
  changes_requested: "warning",
  approved: "success",
};

/** How the Overview's recent activity words each event, in the client's terms. */
export const portalEventLabels: Record<PortalEventKind, string> = {
  invoice_sent: "Invoice sent",
  payment: "Payment received",
  proposal_sent: "Proposal sent",
  proposal_accepted: "You accepted a proposal",
  proposal_declined: "You declined a proposal",
  deliverable_ready: "Ready for your review",
  deliverable_approved: "You approved",
};

/** A portal login's state, on the client page in the admin. */
export const portalUserStatusLabels: Record<PortalUserStatus, string> = {
  active: "Active",
  invited: "Invited",
  suspended: "Suspended",
};

export const portalUserStatusTones: Record<PortalUserStatus, BadgeTone> = {
  active: "success",
  invited: "warning",
  suspended: "neutral",
};
