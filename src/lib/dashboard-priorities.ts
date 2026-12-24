import {
  CalendarClock,
  CalendarX2,
  FileCheck2,
  FolderInput,
  Inbox,
  MessageSquareReply,
  PackageX,
  PhoneCall,
  Sparkles,
  UserRoundPlus,
  UserRoundSearch,
} from "lucide-react";
import { plural } from "@/lib/text";
import type { PriorityInput, PriorityItem, PriorityUrgency } from "@/types/admin";

const ORDER: Record<PriorityUrgency, number> = { late: 0, waiting: 1, new: 2 };

/**
 * The dashboard's "Today's priorities": one line per kind of thing that waits on someone, with a count, a reason
 * and a button straight to it. Late things first, then what waits on the team, then what is new. Zero counts drop out.
 */
export function todayPriorities({ priorities: p, sales, newEnquiries, newApplications }: PriorityInput): PriorityItem[] {
  const items: (PriorityItem | false)[] = [
    p.projectsOverdue > 0 && {
      label: plural(p.projectsOverdue, "project past its due date", "projects past their due date"),
      detail: "Move the date or tell the client",
      href: "/admin/projects?attention=late",
      action: "Review",
      icon: CalendarX2,
      urgency: "late",
    },
    !!sales?.followUpsDue && {
      label: plural(sales.followUpsDue, "lead follow-up due", "lead follow-ups due"),
      detail: "Due today or already late",
      href: "/admin/leads?view=list",
      action: "Follow up",
      icon: PhoneCall,
      urgency: "late",
    },
    p.awaitingReply > 0 && {
      label: plural(p.awaitingReply, "project inbox needs a reply", "project inboxes need a reply"),
      detail: "The client wrote last",
      href: "/admin/projects?attention=reply",
      action: "Reply",
      icon: MessageSquareReply,
      urgency: "waiting",
    },
    p.unassignedReplies > 0 && {
      label: plural(p.unassignedReplies, "older conversation needs a reply", "older conversations need a reply"),
      detail: "Not filed under a project yet",
      href: "/admin/messages?show=unassigned",
      action: "Reply",
      icon: FolderInput,
      urgency: "waiting",
    },
    p.teamRequests > 0 && {
      label: plural(p.teamRequests, "team member request", "team member requests"),
      detail: "A client wants portal access for someone",
      href: p.teamRequestClient ? `/admin/clients/${p.teamRequestClient}#team-requests` : "/admin/clients",
      action: "Decide",
      icon: UserRoundPlus,
      urgency: "waiting",
    },
    p.changesRequested > 0 && {
      label: plural(p.changesRequested, "deliverable sent back", "deliverables sent back"),
      detail: "The client asked for changes",
      href: "/admin/projects?attention=changes",
      action: "Review",
      icon: PackageX,
      urgency: "waiting",
    },
    !!newEnquiries && {
      label: plural(newEnquiries, "new enquiry", "new enquiries"),
      detail: "Not answered yet",
      href: "/admin/enquiries?status=new",
      action: "Open",
      icon: Inbox,
      urgency: "waiting",
    },
    p.projectsDue > 0 && {
      label: plural(p.projectsDue, "project due this week", "projects due this week"),
      detail: "Due in the next 7 days",
      href: "/admin/projects?attention=due",
      action: "View",
      icon: CalendarClock,
      urgency: "new",
    },
    p.awaitingApproval > 0 && {
      label: plural(p.awaitingApproval, "deliverable waiting on the client", "deliverables waiting on the client"),
      detail: "Sent for approval, no answer yet",
      href: "/admin/projects?attention=approval",
      action: "View",
      icon: FileCheck2,
      urgency: "new",
    },
    !!sales?.fresh && {
      label: plural(sales.fresh, "new lead", "new leads"),
      detail: "Not contacted yet",
      href: "/admin/leads?stage=new",
      action: "Open",
      icon: Sparkles,
      urgency: "new",
    },
    !!newApplications && {
      label: plural(newApplications, "new application", "new applications"),
      detail: "Waiting for a first look",
      href: "/admin/hiring/applicants?status=new",
      action: "Review",
      icon: UserRoundSearch,
      urgency: "new",
    },
  ];
  return items.filter((item) => item !== false).sort((a, b) => ORDER[a.urgency] - ORDER[b.urgency]);
}
