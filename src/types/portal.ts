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
  DeliverableStatus,
  DocumentCategory,
  EmailPreferences,
  PortalEvent,
  PortalNextStep,
  PortalNotification,
  ProjectStatus,
} from "@/types/models/portal";
import type { BadgeTone, ButtonVariant } from "@/types/ui";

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
  /** Name the project on each card, for the list across every project. */
  showProject?: boolean;
  /** May approve or ask for changes (the login's approvals permission). */
  canRespond: boolean;
  /** Classes for the wrapper, e.g. padding when the cards sit inside a card. */
  className?: string;
  /** Show this many, with a button for the rest; all of them when left out. */
  initial?: number;
}

export interface DeliverableCardProps {
  deliverable: ClientDeliverable;
  showProject: boolean;
  canRespond: boolean;
}

export interface DeliverableStepsProps {
  status: DeliverableStatus;
}

/** The Deliverables page's three counts, each a link to its part of the page. */
export interface DeliverableSummaryProps {
  waiting: number;
  working: number;
  approved: number;
  canApprove: boolean;
}

export interface DeliverableReviewProps {
  id: string;
  title: string;
}

/** Asks for more changes on a deliverable: on work in hand, or on approved work, which goes back into the works. */
export interface MoreChangesButtonProps {
  id: string;
  title: string;
  reopen: boolean;
}

/** The client's first notes on a deliverable and every request for more changes since, as a timeline. */
export interface DeliverableRequestListProps {
  deliverable: ClientDeliverable;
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
  /** Sent as the form's `decision`, when the action needs one. */
  decision?: string;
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

/** A portal page's banner: the site's dark hero with a teal glow, its title, a line about it and its buttons. */
export interface PortalHeroProps {
  icon: LucideIcon;
  /** The small label above the title, usually the page's name. */
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Shown on the right instead of the icon, e.g. the person's photo. */
  visual?: ReactNode;
  /** Under the title, across the banner: counts, a meter. */
  children?: ReactNode;
}

/** A titled part of a page, with an icon, a count and an anchor. */
export interface PortalSectionProps {
  id?: string;
  icon: LucideIcon;
  tone?: BadgeTone;
  title: string;
  description?: string;
  count?: number;
  children: ReactNode;
}

/** A card's heading with an icon in a tinted tile. */
export interface PortalCardHeaderProps {
  icon: LucideIcon;
  tone?: BadgeTone;
  title: string;
  description?: ReactNode;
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

/** Someone in a conversation: their photo or initials, with a small Wispa mark for the team. */
export interface ChatAvatarProps {
  name: string;
  photo: string | null;
  staff: boolean;
  className?: string;
}

/** A line with the day ("Today", "Yesterday", a date) above the first message of each day, in the viewer's zone. */
export interface MessageDayDividerProps {
  value: string;
  /** The message before it; the line shows when the day changed since then. */
  previous: string | null;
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
  /** Other words for the fields, e.g. "What do you need?" and "Details" for a new request. */
  subjectLabel?: string;
  subjectPlaceholder?: string;
  bodyLabel?: string;
  bodyPlaceholder?: string;
}

/** The overview's forms that open in a dialog. */
export type QuickActionDialog = "request" | "share" | "question";

/** One "How can we help?" tile: a dialog to open, or `meet` for the Meetings page. */
export interface QuickAction {
  key: QuickActionDialog | "meet";
  icon: LucideIcon;
  title: string;
  text: string;
  cta: string;
  shown: boolean;
}

/** What the overview's "How can we help?" tiles may offer this login. */
export interface QuickActionsProps {
  projects: { value: string; label: string }[];
  canMessage: boolean;
  canShare: boolean;
  canMeet: boolean;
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
  /** Places left and the limit, for sending a turned-down request again. */
  remaining: number;
  limit: number;
}

export interface RequestMemberButtonProps {
  /** Seats left: logins and waiting requests count against the limit. */
  remaining: number;
  limit: number;
  /** A turned-down request to send again: the form starts with what it asked for. */
  again?: ClientTeamRequest;
}

/** The portal's places, as a row of blocks: people who can sign in, requests waiting, places free. */
export interface SeatMeterProps {
  members: number;
  waiting: number;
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

export interface EmailPreferencesFormProps {
  emails: EmailPreferences;
  /** Which switches apply to this login: someone without the messages permission gets no message emails anyway. */
  canMessage: boolean;
  canMeet: boolean;
}

export interface ShareFileFieldsProps {
  /** The client's projects to share against; with one, it is picked for them. */
  projects: { value: string; label: string }[];
}

export interface PortalActivityListProps {
  events: PortalEvent[];
  /** Name the project on each line, where events come from every project. */
  showProject?: boolean;
  /** Show this many, with a button for the rest; all of them when left out. */
  initial?: number;
}

export interface PortalMeetingListProps {
  meetings: ClientMeeting[];
  empty: ReactNode;
  /** May message the team, so a meeting added by hand offers to ask for another time. */
  canMessage?: boolean;
  /** Show this many, with a button for the rest; all of them when left out. */
  initial?: number;
}

export interface MeetingBookerProps {
  booking: PortalBooking;
}

export interface CalBookerProps {
  embed: CalEmbed;
  /** What the booker is for, for screen readers. */
  label: string;
}
