import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { FormAction } from "@/types/actions";
import type { CalEmbed, PortalBooking } from "@/types/calcom";
import type { PortalPermission } from "@/types/models/projects";
import type { ClientTeamRequest, PortalTeammate } from "@/types/models/team-requests";
import type {
  ClientDeliverable,
  ClientDocument,
  ClientInvoiceSummary,
  ClientMeeting,
  ClientMessage,
  ClientMilestone,
  ClientPayment,
  ClientProject,
  ClientProposalSummary,
  ClientTeamMember,
  ClientThread,
  LatestProgress,
  PortalAlert,
  PortalEvent,
  PortalNotification,
} from "@/types/models/portal";

export interface PortalNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown only to logins with this permission. */
  permission?: PortalPermission;
}

export interface PortalNavProps {
  /** A column in the sidebar, or a scrolling row of tabs on small screens. */
  layout: "rail" | "tabs";
  /** The login's permissions; every tab shows until they are known. */
  permissions?: PortalPermission[];
}

export type PortalNavGateProps = Pick<PortalNavProps, "layout">;

export interface PortalProfileMenuProps {
  name: string;
  email: string;
  clientName: string;
  photo: string | null;
}

export interface ProgressBarProps {
  value: number;
  label: string;
}

export interface ProjectProgressListProps {
  projects: ClientProject[];
}

export interface DeliverableListProps {
  deliverables: ClientDeliverable[];
  /** Name the project on each row, for the list across every project. */
  showProject?: boolean;
  /** May approve or ask for changes (the login's approvals permission). */
  canRespond: boolean;
}

export interface DeliverableReviewProps {
  id: string;
  title: string;
}

export interface ProposalAnswerProps {
  id: string;
  /** The total, formatted, for the confirmation. */
  total: string;
}

/** A yes/no answer confirmed in a dialog, with a note: approving work, asking for changes, accepting a proposal. */
export interface DecisionDialogProps {
  title: string;
  description?: string;
  action: FormAction;
  /** Sent as the form's `decision`. */
  decision: string;
  submitLabel: string;
  intro?: ReactNode;
  note: { label: string; required?: boolean; placeholder?: string };
  onClose: () => void;
}

export interface PortalPageHeaderProps {
  title: string;
  description?: string;
  back?: { href: string; label: string };
  /** Beside the title, e.g. a status badge. */
  badge?: ReactNode;
  actions?: ReactNode;
}

export interface MilestoneListProps {
  milestones: ClientMilestone[];
}

export interface LatestProgressProps {
  latest: LatestProgress;
}

/** One part of the "Latest progress" card: an icon in its tone, a heading and its list. */
export interface ProgressSectionProps {
  icon: LucideIcon;
  /** Text colour class for the icon. */
  tone: string;
  title: string;
  children: ReactNode;
}

export interface ProjectTeamProps {
  team: ClientTeamMember[];
}

export interface InvoiceListProps {
  invoices: ClientInvoiceSummary[];
}

export interface ProposalListProps {
  proposals: ClientProposalSummary[];
}

export interface PaymentHistoryProps {
  payments: ClientPayment[];
}

export interface DocumentListProps {
  documents: ClientDocument[];
}

export interface ThreadListProps {
  threads: ClientThread[];
  /** Leave out the project's name, when the list shows one project. */
  hideProject?: boolean;
}

/** One project's conversations, as a filter on the Messages page. */
export interface ThreadFilterTab {
  label: string;
  href: string;
  active: boolean;
  unread: number;
}

export interface ThreadProjectTabsProps {
  tabs: ThreadFilterTab[];
}

export interface MessageThreadProps {
  threadId: string;
  messages: ClientMessage[];
}

export interface MessageComposerProps {
  action: FormAction;
  /** A new conversation also asks for a subject and, optionally, a project. */
  projects?: { value: string; label: string }[];
  submitLabel: string;
  /** Clear the form once sent (replies); a new conversation opens its own page instead. */
  resetOnSuccess?: boolean;
}

export interface FilePickerProps {
  files: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
  error?: string;
}

export interface NewThreadButtonProps {
  projects: { value: string; label: string }[];
}

export interface TeamMemberListProps {
  members: PortalTeammate[];
}

export interface TeamRequestHistoryProps {
  requests: ClientTeamRequest[];
}

export interface RequestMemberButtonProps {
  /** Seats left: logins and waiting requests count against the limit. */
  remaining: number;
  limit: number;
}

export interface ThreadReadBeaconProps {
  threadId: string;
  /** A Server Action that marks the thread read for whoever is signed in. */
  action: (threadId: string) => Promise<void>;
}

export interface PortalBellProps {
  unread: number;
}

export interface PortalNotificationItemProps {
  notification: PortalNotification;
}

export interface ProfileFormProps {
  name: string;
  phone: string | null;
  jobTitle: string | null;
}

export interface ProfilePhotoFormProps {
  name: string;
  photo: string | null;
}

export interface ShareFileFieldsProps {
  /** The client's projects to share against; with one, it is picked for them. */
  projects: { value: string; label: string }[];
}

export interface PortalActivityListProps {
  events: PortalEvent[];
}

export interface PortalAlertsProps {
  alerts: PortalAlert[];
}

export interface PortalMeetingListProps {
  meetings: ClientMeeting[];
  empty: ReactNode;
}

export interface MeetingBookerProps {
  booking: PortalBooking;
}

export interface CalBookerProps {
  embed: CalEmbed;
  /** What the booker is for, for screen readers. */
  label: string;
}
