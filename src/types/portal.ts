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
  ClientProjectCard,
  ClientProposalSummary,
  ClientTeamMember,
  ClientThread,
  DocumentCategory,
  PortalEvent,
  PortalNextStep,
  PortalNotification,
  ProjectStatus,
} from "@/types/models/portal";
import type { ButtonVariant } from "@/types/ui";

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

export interface ProgressRingProps {
  value: number;
  label: string;
}

export interface TeamAvatarsProps {
  names: string[];
  /** Faces shown before the rest are counted as "+N". */
  max?: number;
}

export interface ProjectCardProps {
  project: ClientProjectCard;
}

export interface ProjectCardsProps {
  projects: ClientProjectCard[];
}

export interface NextStepsCardProps {
  steps: PortalNextStep[];
}

export interface NextMeetingCardProps {
  meeting: ClientMeeting | null;
  /** Name the project, on the Overview where meetings come from every project. */
  showProject?: boolean;
}

export interface MilestoneTimelineProps {
  milestones: ClientMilestone[];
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

/** What a file is, for its icon and whether it can show a preview. */
export type FileKind = "pdf" | "image" | "video" | "document" | "sheet" | "slides" | "archive" | "other";

export interface FileTypeIconProps {
  name: string;
  mimeType?: string | null;
  /** "sm" for a file in a message, "md" for a document card, "lg" for a deliverable. */
  size?: "sm" | "md" | "lg";
}

export interface DeliverablePreviewProps {
  deliverable: ClientDeliverable;
}

/** A meeting as a calendar needs it. */
export type CalendarMeeting = Pick<ClientMeeting, "id" | "title" | "projectName" | "startsAt" | "endsAt" | "meetingUrl">;

export interface AddToCalendarProps {
  meeting: ClientMeeting;
}

export interface DocumentCardProps {
  document: ClientDocument;
}

export interface DocumentFiltersProps {
  /** The search as it is now, the project picked and the kind of file open ("" for all of either). */
  q: string;
  project: string;
  category: string;
  projects: { value: string; label: string }[];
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
  /** More fields under the note, e.g. a file to attach. */
  children?: ReactNode;
}

export interface PortalPageHeaderProps {
  title: string;
  description?: string;
  back?: { href: string; label: string };
  /** Beside the title, e.g. a status badge. */
  badge?: ReactNode;
  actions?: ReactNode;
}

/** Where a step stands on the timeline: finished, the one being worked on now, or still to come. */
export type MilestoneStage = "done" | "current" | "upcoming";

/** The input for a project's one-line "What's happening now". */
export interface HeadlineInput {
  status: ProjectStatus;
  progress: number;
  /** The step being worked on; null when there is none or the login may not see steps. */
  current: Pick<ClientMilestone, "title" | "dueDate"> | null;
  waiting: Pick<ClientDeliverable, "title">[];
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

/** A kind of file the Documents page can show on its own: one of the team's categories, or the files the client shared. */
export type DocumentTab = DocumentCategory | "yours";

export interface ThreadListProps {
  threads: ClientThread[];
  /** Leave out the project's name, when the list shows one project. */
  hideProject?: boolean;
}

/** One choice in a row of filters: a project on Messages and Deliverables, a kind of file on Documents. */
export interface FilterTab {
  label: string;
  href: string;
  active: boolean;
  /** Shown as a badge when above zero: unread messages, work to review, files. */
  count: number;
}

export interface FilterTabsProps {
  tabs: FilterTab[];
  /** What the row narrows, for screen readers: "Conversations by project". */
  label: string;
  /** Read out after each count: " unread", " to review". */
  countLabel: string;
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
  /** A new conversation's subject, filled in to start with. */
  defaultSubject?: string;
}

export interface FilePickerProps {
  files: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
  error?: string;
}

export interface NewThreadButtonProps {
  projects: { value: string; label: string }[];
  /** The button's words; "New message" unless set. */
  label?: string;
  /** A subject to start from, e.g. "Question about Website". */
  subject?: string;
  variant?: ButtonVariant;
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
  /** Name the project on each line, where events come from every project. */
  showProject?: boolean;
}

export interface PortalMeetingListProps {
  meetings: ClientMeeting[];
  empty: ReactNode;
  /** May message the team, so a meeting added by hand offers to ask for another time. */
  canMessage?: boolean;
}

export interface MeetingBookerProps {
  booking: PortalBooking;
}

export interface CalBookerProps {
  embed: CalEmbed;
  /** What the booker is for, for screen readers. */
  label: string;
}
