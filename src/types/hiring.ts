import type { DriveTrace } from "@/types/drive";
import type { OtherApplication } from "@/types/people";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { ActionResult, FormAction } from "@/types/actions";
import type { SelectOption } from "@/types/common";
import type { JobOpening } from "@/types/models/content";
import type {
  ApplicantOverview,
  ApplicationSource,
  CandidateEmailKey,
  ConfirmationStatus,
  Department,
  DepartmentColor,
  DepartmentHiring,
  DocumentVisibility,
  FolderCrumb,
  HiringProgress,
  HiringSettings,
  HrDocument,
  HrEmailTemplate,
  HrFolder,
  Interview,
  InterviewConflict,
  InterviewFeedback,
  InterviewStatus,
  JobOverview,
  JobStatus,
  JobStatusChange,
  MeetingProvider,
  Recommendation,
  ScreeningAnswer,
} from "@/types/models/hiring";
import type { JobTeam } from "@/types/offers";
import type { DecisionKind, Suggestion } from "@/types/models/scoring";
import type { ScoringLinkCardProps } from "@/types/scoring";
import type { Application, ApplicationRow, ApplicationStatus } from "@/types/models/inbox";
import type { EntityOption } from "@/types/services";
import type { BadgeTone, ButtonSize, ButtonVariant } from "@/types/ui";
import type { ApplicantFiltersInput, InterviewFiltersInput, JobFiltersInput } from "@/types/validations";

// --- Config ----------------------------------------------------------------------

export interface JobStatusConfig {
  label: string;
  hint: string;
  dot: string;
  chip: string;
}

export interface JobStatusChangeConfig {
  label: string;
  /** "published", "paused"…: for the activity log and refusals. */
  past: string;
  /** The statuses it applies to. */
  from: readonly JobStatus[];
  to: JobStatus;
  /** The toast once it's done. */
  done: string;
}

export interface DepartmentColorClasses {
  label: string;
  dot: string;
  chip: string;
}

// --- Services --------------------------------------------------------------------

/** The job list’s filters; any can be left out. */
export type JobFilters = Partial<JobFiltersInput>;

/** Jobs per status under the other filters, for the status tabs. */
export type JobStatusCounts = Record<JobStatus | "all", number>;

export interface JobList {
  jobs: JobOpening[];
  counts: JobStatusCounts;
  /** Every job, filtered or not: the last one can't move further down. */
  total: number;
}

/** A job after its status changed: its slug, so its page can be refreshed. */
export interface JobStatusResult {
  slug: string;
  status: JobStatus;
}

/** The parts of a job its pay is written from. */
export type JobPay = Pick<JobOpening, "salaryRange" | "salaryMin" | "salaryMax" | "salaryCurrency" | "salaryPeriod">;

/** How close a job's application deadline is. */
export interface JobDeadline {
  state: "none" | "upcoming" | "soon" | "today" | "passed";
  /** Whole days left; negative once passed, null without a deadline. */
  days: number | null;
  label: string;
}

/** One line of the Overview's "Needs attention". */
export interface HiringAttentionItem {
  key: string;
  tone: BadgeTone;
  count: number;
  label: string;
  href: string;
}

// --- Components ------------------------------------------------------------------

/** What the signed-in person may do to jobs, worked out once on the server. */
export interface JobAccess {
  create: boolean;
  edit: boolean;
  publish: boolean;
  delete: boolean;
}

export interface JobStatusBadgeProps {
  status: JobStatus;
  className?: string;
}

export interface DepartmentChipProps {
  name: string;
  color: DepartmentColor;
  className?: string;
}

export interface JobStatusTabsProps {
  status?: JobStatus;
  counts: JobStatusCounts;
  hrefs: Record<JobStatus | "all", string>;
}

export interface JobFilterBarProps {
  filters: JobFilters;
  departments: SelectOption[];
  locations: string[];
  resetHref: string;
}

export interface JobCardProps {
  job: JobOpening;
  /** Today in the team's zone (yyyy-mm-dd), for the deadline. */
  today: string;
  access: JobAccess;
  /** Whether it is last in the whole list, so it can't move further down. */
  last: boolean;
}

export interface JobDeadlineProps {
  closesAt: string | null;
  today: string;
  status: JobStatus;
}

/** The fields the actions menu and the status buttons need. */
export type JobMenuJob = Pick<JobOpening, "id" | "title" | "slug" | "status" | "position" | "applicationCount">;

export interface JobActionsMenuProps {
  job: JobMenuJob;
  access: JobAccess;
  last: boolean;
}

/** One item of the job's actions menu that runs a Server Action at once. */
export interface JobMenuButtonProps {
  action: () => Promise<ActionResult>;
  label: string;
  icon: LucideIcon;
  disabled?: boolean;
  /** Runs once it has worked, e.g. to close the menu. */
  onDone?: () => void;
}

export interface JobStatusButtonsProps {
  job: JobMenuJob;
}

export interface JobStatusButtonProps {
  job: JobMenuJob;
  change: Exclude<JobStatusChange, "close">;
}

/** Close and Delete ask first: each dialog runs its own action. */
export interface JobDialogProps {
  job: JobMenuJob;
  open: boolean;
  onClose: () => void;
}

export interface JobOpeningFormProps {
  action: FormAction;
  initial?: JobOpening;
  departments: SelectOption[];
  /** Locations already used, offered as suggestions. */
  locations: string[];
  /** How its CVs are scored, for the card that opens the setup; null for a job not saved yet. */
  scoring: ScoringLinkCardProps["scoring"];
  /** Who can be the job’s recruiter or hiring manager. */
  staff: SelectOption[];
  /** Who they are now; none for a job not saved yet. */
  team?: JobTeam | null;
  canPublish: boolean;
}

/** A part of an old CV match as HR reads it. */
export interface ScreeningPartConfig {
  label: string;
}

export interface ScreeningAnswersProps {
  answers: ScreeningAnswer[];
}

export interface DepartmentManagerProps {
  departments: Department[];
  canEdit: boolean;
  canDelete: boolean;
}

export interface DepartmentRowProps {
  department: Department;
  canEdit: boolean;
  canDelete: boolean;
}

export interface DepartmentColorPickerProps {
  name: string;
  defaultValue: DepartmentColor;
  label: string;
}

export interface HiringAttentionProps {
  items: HiringAttentionItem[];
}

export interface DepartmentBreakdownProps {
  rows: DepartmentHiring[];
}

export interface DeadlineListProps {
  jobs: JobOpening[];
  today: string;
}

// --- Recruitment: config -----------------------------------------------------------

export interface HiringProgressConfig {
  label: string;
  hint: string;
  tone: BadgeTone;
}

export type InterviewMode = "video" | "phone" | "on_site";

export interface MeetingProviderConfig {
  label: string;
  /** An example link for the field; empty for in person. */
  placeholder: string;
}

export type TemplatePlaceholder =
  | "first_name"
  | "candidate_name"
  | "job_title"
  | "department"
  | "company"
  | "sender_name"
  | "interview_title"
  | "round"
  | "interview_date"
  | "interview_time"
  | "time_zone"
  | "duration"
  | "interviewers"
  | "meeting_link"
  | "instructions";

/** What fills a template's placeholders; missing ones are left empty. */
export type TemplateValues = Partial<Record<TemplatePlaceholder, string | null>>;

export interface HrEmailTemplateConfig {
  label: string;
  /** When it is sent, for the template editor. */
  hint: string;
  subject: string;
  body: string;
}

// --- Recruitment: services -----------------------------------------------------------

/** The applicant lists' filters; any can be left out. */
export type ApplicantFilters = Partial<ApplicantFiltersInput>;

/** How a stage is changed: why, and whether someone chose it or something else led to it. */
export interface StageChange {
  reason?: string | null;
  kind?: DecisionKind;
}

/** What goes with moving someone: why, when it needs a reason, and the stage they have to be in still. */
export interface StageMove {
  reason?: string | null;
  from?: ApplicationStatus;
}

/** A shortlisted candidate's next interview, in brief. */
export interface NextInterview {
  id: string;
  startsAt: Date;
  round: number;
  status: InterviewStatus;
  confirmation: ConfirmationStatus;
}

export interface ShortlistedApplicantRow extends ApplicationRow {
  next_interview: (Omit<NextInterview, "startsAt"> & { startsAt: string }) | null;
  completed_interviews: number;
}

export interface ShortlistedApplicant extends Application {
  nextInterview: NextInterview | null;
  completedInterviews: number;
}

/** The newest email from one template: whether it went and when. */
export interface TemplateEmailStatus {
  id: string;
  status: "sent" | "failed";
  at: Date;
}

export interface SelectedApplicantRow extends ApplicationRow {
  feedback_rating: number | null;
  feedback_count: number;
  hire_votes: number;
  document_count: number;
  offer_email: (Omit<TemplateEmailStatus, "at"> & { at: string }) | null;
}

export interface SelectedApplicant extends Application {
  /** The average of every interviewer's rating, to one decimal. */
  feedbackRating: number | null;
  feedbackCount: number;
  /** Feedback recommending a hire or a strong hire. */
  hireVotes: number;
  documentCount: number;
  offerEmail: TemplateEmailStatus | null;
}

/** A candidate email filled in from its template, for HR to read and change before sending. */
export interface CandidateDraft {
  to: string;
  name: string;
  subject: string;
  message: string;
}

/** What an interview email says about the interview. */
export interface InterviewForEmail {
  title: string;
  round: number;
  startsAt: Date;
  endsAt: Date;
  timeZone: string;
  provider: MeetingProvider;
  meetingUrl: string | null;
  location: string | null;
  instructions: string | null;
}

/** The candidate's own view of an interview, on the public confirm page. Never carries internal notes. */
export interface PublicInterview {
  firstName: string;
  jobTitle: string;
  company: string;
  title: string;
  round: number;
  startsAt: Date;
  endsAt: Date;
  timeZone: string;
  provider: MeetingProvider;
  meetingUrl: string | null;
  location: string | null;
  instructions: string | null;
  status: InterviewStatus;
  confirmation: ConfirmationStatus;
  /** False once it is over, cancelled or too long ago to answer. */
  answerable: boolean;
}

/** One week of the interview calendar: its Monday and seven days of interviews. */
export interface InterviewWeek {
  start: string;
  days: { day: string; interviews: Interview[] }[];
}

export interface InterviewCounts {
  upcoming: number;
  today: number;
  awaiting: number;
  feedback: number;
  completed: number;
  cancelled: number;
}

/** An application as a stage change reads it, locked. */
export interface CurrentApplication {
  id: string;
  name: string;
  job_title: string;
  status: ApplicationStatus;
  rejected_from: ApplicationStatus | null;
  withdrawn_from: ApplicationStatus | null;
  hiring_progress: HiringProgress | null;
  rejection_reason: string | null;
  archived: boolean;
  suggestion: Suggestion | null;
  total: number | null;
}

/** An applicant about to be archived or restored, with what has to be finished first. */
export interface ArchivableRow {
  id: string;
  name: string;
  job_title: string;
  archived: boolean;
  has_interview: boolean;
  has_offer: boolean;
}

export const REMOVAL_REASONS = ["asked", "mistake"] as const;
export type RemovalReason = (typeof REMOVAL_REASONS)[number];

/** An applicant as their emails read them. */
export interface CandidateRow {
  id: string;
  name: string;
  email: string;
  status: ApplicationStatus;
  phone: string | null;
  job_title: string;
  department_name: string | null;
  hiring_progress: HiringProgress | null;
  archived: boolean;
}

/** What the scheduling wizard starts from: the candidate, the next round and the invitation's wording. */
export interface InterviewPlan {
  applicationId: string;
  candidateName: string;
  candidateEmail: string;
  jobTitle: string;
  status: ApplicationStatus;
  /** Where to call them, for a phone interview. */
  phone: string | null;
  nextRound: number;
  /** What the interviewers said in each round so far, for whether the next one has the go-ahead. */
  said: { round: number; recommendation: Recommendation }[];
  template: { subject: string; body: string };
  /** The candidate's own placeholders; the wizard adds the interview's. */
  values: TemplateValues;
}

/** A candidate who can be given a time when several are booked at once. */
export interface BulkCandidate {
  id: string;
  name: string;
  email: string;
  jobTitle: string;
  status: ApplicationStatus;
  phone: string | null;
  nextRound: number;
  /** Why their next round needs a reason, so it is booked on its own; null when it can be booked here. */
  problem: string | null;
  /** One per opening of the page, so trying again never books them twice. */
  requestKey: string;
}

/** What booking several candidates at once starts from. */
export interface BulkInterviewPlan {
  candidates: BulkCandidate[];
  template: { subject: string; body: string };
}

/** An interview as its emails read it. */
export interface InterviewEmailRow {
  id: string;
  application_id: string;
  title: string;
  round_number: number;
  starts_at: Date;
  ends_at: Date;
  time_zone: string;
  meeting_provider: MeetingProvider;
  meeting_url: string | null;
  location: string | null;
  candidate_instructions: string | null;
  confirmation_token: string | null;
  created_by_name: string | null;
  interviewers: string[];
}

/** An interview locked for a change, with who interviews on it. */
export interface LockedInterview {
  id: string;
  title: string;
  status: InterviewStatus;
  starts_at: Date;
  ends_at: Date;
  meeting_url: string | null;
  cal_booking_uid: string | null;
  application_id: string;
  candidate: string;
  candidate_email: string;
  participant_ids: string[];
}

/** What the Documents manager shows for one folder, or for a search across every folder. */
export interface FolderView {
  /** Null at the top level. */
  folder: HrFolder | null;
  crumbs: FolderCrumb[];
  folders: HrFolder[];
  documents: HrDocument[];
  /** Every tag in use, for the tag filter. */
  tags: string[];
  /** True when the lists are search results rather than one folder's contents. */
  searching: boolean;
}

/** What an access check reads about an HR file. */
export interface HrDocumentAccessRow {
  filename: string;
  storage_path: string;
  mime_type: string;
  visibility: DocumentVisibility;
  application_id: string | null;
  folder_id: string;
}

export interface InterviewAnswerProps {
  token: string;
  confirmation: ConfirmationStatus;
}

// --- Recruitment: components ---------------------------------------------------------

export interface AppliedDatesProps {
  from?: string;
  to?: string;
  /** Today in London; the months offered end with its month. */
  today: string;
  labelClass: string;
}

export interface ApplicantFilterBarProps {
  /** The page the form submits to. */
  action: string;
  filters: ApplicantFilters;
  departments: SelectOption[];
  jobs: EntityOption[];
  /** The years people applied in. With them the bar looks further back too: by year, by skill and at archived people. */
  years?: number[];
  /** Adds a stage filter (the Applicants table); elsewhere the stage is the page. */
  showStatus?: boolean;
  resetHref: string;
}

export interface ViewToggleProps {
  /** Names the group for screen readers. */
  label: string;
  current: string;
  options: { value: string; label: string; href: string; icon: LucideIcon }[];
}

export interface BulkCheckboxProps {
  group: string;
  id: string;
  /** Whose box it is, for screen readers. */
  label: string;
  disabled?: boolean;
}

/** What the Overview's "To do" list is made from. */
export interface HiringTodo {
  jobs: JobOverview | null;
  applicants: ApplicantOverview | null;
  /** CVs on the Please check tab. */
  toCheck: number;
  /** Null for someone who can't see interviews. */
  interviews: Pick<InterviewCounts, "feedback" | "awaiting"> | null;
  /** Look-alikes nobody has answered yet. */
  duplicates: number;
}

/** Someone in a list with tick boxes. */
export type BulkPerson = Pick<Application, "id" | "name" | "status" | "suggestion" | "jobId" | "score" | "oldScoring">;

export interface BulkMoveOptions {
  people: BulkPerson[];
  action: (ids: string[], to: ApplicationStatus, reason?: string) => Promise<ActionResult>;
  onDone: () => void;
}

export interface CompareButtonProps {
  people: BulkPerson[];
}

export interface ApplicantBulkBarProps {
  people: BulkPerson[];
  canDecide: boolean;
  /** The list shows archived people: "only" offers Restore, "all" offers both. */
  archived: ApplicantFilters["archived"];
}

export interface ArchiveButtonProps {
  applicationId: string;
  archived: boolean;
  redirectTo?: string;
}

export interface ArchivedNoticeProps {
  applicationId: string;
  archivedAt: Date;
  byName: string | null;
  canRestore: boolean;
}

export interface RemoveApplicantDialogProps {
  applicationId: string;
  name: string;
  /** Their applications for other jobs. */
  others: Pick<OtherApplication, "id" | "jobTitle">[];
  /** How many HR documents are tied to them. */
  documents: number;
  /** Their CVs in Google Drive, in every account, and those of their other applications. */
  copies: DriveTrace[];
  otherCopies: DriveTrace[];
  /** Whether there is a Google Drive backup at all: its lists name everyone. */
  inDrive: boolean;
}

export interface CandidateEmailDialogProps {
  applicationId: string;
  name: string;
  email: string;
  jobTitle: string;
  /** The template it starts from; without one it starts blank. */
  template?: CandidateEmailKey;
  /** What the opening button says. */
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** False when Resend isn't set up: the button explains instead of opening. */
  emailReady: boolean;
  /** Opens by itself, for a link that came to write this email. */
  startOpen?: boolean;
}

export interface CvDownloadButtonProps {
  applicationId: string;
  filename: string | null;
}

/** What the portal can show of a CV. None: it has to be downloaded. */
export type CvView = { kind: "pdf"; url: string } | { kind: "text"; text: string } | { kind: "none" };

export interface ViewCvButtonProps {
  applicationId: string;
  name: string;
  filename: string | null;
  /** Only the icon, for a table row. */
  compact?: boolean;
  className?: string;
}

export interface CvPageProps {
  /** Null while it loads. */
  view: CvView | null;
  name: string;
}

export interface SourceSelectProps {
  applicationId: string;
  source: ApplicationSource;
  disabled?: boolean;
}

/** What an application keeps of these: null shows the CV's, empty means HR says there is none. */
export interface GivenLinks {
  location: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
}

export const CANDIDATE_LINKS = ["location", "linkedin", "github"] as const;

/** Where someone lives and their pages, as shown. */
export type CandidateLinks = Record<(typeof CANDIDATE_LINKS)[number], string | null>;

export interface CandidateLinksDialogProps {
  applicationId: string;
  links: CandidateLinks;
}

export interface CandidateLinksListProps extends CandidateLinksDialogProps {
  canEdit: boolean;
}

export interface RejectionReasonDialogProps {
  applicationId: string;
  reason: string | null;
}

export interface DocumentLinkButtonProps {
  documentId: string;
  filename: string;
  mode: "download" | "preview";
}

/** Coming up, happening now, over but not marked as done, or settled. */
export type InterviewPhase = "upcoming" | "running" | "finished" | "completed" | "no_show" | "cancelled";

export interface InterviewStatusBadgesProps {
  interview: Pick<Interview, "status" | "confirmation" | "startsAt" | "endsAt">;
}

export interface InterviewListProps {
  interviews: Interview[];
  empty: string;
}

/**
 * What an applicant's interviews need next: one is coming up, one is over and has no feedback, all are over with
 * feedback, or there is none.
 */
export type InterviewStep = "booked" | "feedback" | "decide" | "book";

export interface ApplicantInterviewsProps {
  applicationId: string;
  status: ApplicationStatus;
  interviews: Interview[];
  /** The viewer: only the people on an interview can leave feedback on it. */
  actorId: string;
  canSchedule: boolean;
}

export interface FeedbackListProps {
  feedback: InterviewFeedback[];
  empty: string;
  /** Names the interview and round on each, for a candidate's feedback across rounds. */
  showInterview?: boolean;
}

export interface DocumentListProps {
  documents: HrDocument[];
  empty: string;
}

export interface InterviewFilterBarProps {
  filters: InterviewFiltersInput;
  departments: SelectOption[];
  /** Empty for interviewers who only see their own interviews. */
  interviewers: SelectOption[];
  resetHref: string;
}

export interface InterviewTableProps {
  interviews: Interview[];
  title: ReactNode;
  empty: ReactNode;
  filters?: ReactNode;
}

export interface InterviewCalendarProps {
  week: InterviewWeek;
  previousHref: string;
  nextHref: string;
  todayHref: string;
}

export interface WizardStepperProps {
  steps: readonly string[];
  current: number;
  onPick: (step: number) => void;
}

export interface InterviewerPickerProps {
  legend: string;
  team: SelectOption[];
  /** The ticked team members' ids. */
  people: string[];
  error?: string;
  disabled?: boolean;
  onChange: (people: string[]) => void;
}

export interface ConflictNoticeProps {
  conflicts: InterviewConflict[];
}

export interface InterviewWizardProps {
  plan: InterviewPlan;
  team: SelectOption[];
  /** One per opening of the wizard, so pressing Schedule twice books one interview. */
  requestKey: string;
  emailReady: boolean;
  /** Cal.com's API is set up, so choosing Cal.com books it there and makes the link. */
  calBooks: boolean;
  /** Today in London, the earliest day offered. */
  today: string;
}

export interface BulkInterviewFormProps {
  plan: BulkInterviewPlan;
  team: SelectOption[];
  emailReady: boolean;
  calBooks: boolean;
  /** Today in London, the earliest day offered. */
  today: string;
}

/** Where one candidate's booking has got to while several are booked. */
export type BulkBooking = { status: "booking" } | { status: "booked"; interviewId: string; note: string } | { status: "failed"; message: string };

export interface BulkTimeRowProps {
  candidate: BulkCandidate;
  /** Their time, or null when the day has no room for them. */
  time: string | null;
  slots: InterviewSlot[];
  /** Times given to the other candidates, by time, with whose they are. */
  others: { slot: InterviewSlot; name: string }[];
  minutes: number;
  booking: BulkBooking | undefined;
  disabled: boolean;
  onPick: (time: string) => void;
}

/** The times of one day, as the interview forms show them. */
export interface InterviewSlots {
  status: "idle" | "loading" | "ready" | "failed";
  slots: InterviewSlot[];
  message?: string;
}

/** A free time on the clocks of the interview's zone. Without a length when Cal.com didn't say. */
export interface FreeSlot {
  time: string;
  minutes: number | null;
}

/** A time in a picker: free, or taken by whoever `taken` names, and then shown disabled. */
export interface InterviewSlot extends FreeSlot {
  taken: string | null;
}

/** Something already in the diary that day. */
export interface BookedTime {
  startsAt: Date;
  endsAt: Date;
  /** Who it is with, for the disabled time. */
  label: string;
  /** One of the interviewers is in it, so nothing else can be booked over it. */
  busy: boolean;
}

export interface UseInterviewSlotsOptions {
  day: string;
  timeZone: string;
  /** Times come from Cal.com; otherwise from the working day. */
  cal: boolean;
  /** Whose other interviews are taken times. For an interview being moved, its own interviewers count instead. */
  participantIds?: string[];
  /** The length of a time outside Cal.com, whose event sets its own. */
  duration?: number;
  /** Asks only while true. */
  enabled: boolean;
  /** The interview being moved, so the time it holds counts as free. */
  interviewId?: string;
  attempt?: number;
}

export interface InterviewSlotPickerProps {
  /** Apart per form, for the day field's id. */
  id: string;
  day: string;
  time: string;
  today: string;
  timeZone: string;
  found: InterviewSlots;
  onDay: (day: string) => void;
  onTime: (time: string) => void;
}

export interface RescheduleFieldsProps {
  day: string;
  time: string;
  duration: number;
  timeZone: string;
  provider: MeetingProvider;
  meetingUrl: string | null;
  location: string | null;
  /** The candidate's number, for a phone interview. */
  phone: string | null;
  emailReady: boolean;
  interviewId: string;
  calBooks: boolean;
  today: string;
}

export interface RescheduleDialogProps {
  interview: Interview;
  emailReady: boolean;
  calBooks: boolean;
  today: string;
}

export interface CancelInterviewDialogProps {
  interviewId: string;
  candidateName: string;
  emailReady: boolean;
  /** Booked on Cal.com, which tells the candidate itself when it is cancelled. */
  calBooked: boolean;
}

export interface FeedbackFormProps {
  interviewId: string;
  /** Their feedback so far, to change. */
  feedback: InterviewFeedback | null;
}

export interface RatingInputProps {
  name: string;
  label: string;
  defaultValue: number | null;
}

/** Someone who has waited past their stage's limit. */
export interface LatePersonRow {
  id: string;
  name: string;
  status: ApplicationStatus;
  /** Null when the job has no recruiter, or theirs has left. */
  recruiter_id: string | null;
  [column: string]: unknown;
}

export interface LateFeedbackRow {
  id: string;
  title: string;
  name: string;
  recruiter_id: string | null;
  /** Those who haven't given feedback yet. */
  interviewers: string[];
  [column: string]: unknown;
}

/** One job's numbers for the Overview. The four suggestions leave out CVs to check and people without a score. */
export type JobNumbers = Record<Suggestion, number> & {
  jobId: string;
  files: number;
  people: number;
  unscored: number;
  /** CVs whose two checks disagree. */
  disagree: number;
  average: number | null;
  /** Still in New. */
  waiting: number;
  interviewing: number;
  atOffer: number;
  hired: number;
  left: number;
};

export interface SuggestionBarProps {
  jobId: string;
  counts: Record<Suggestion, number>;
}

export type HiringFunnelProps = Pick<JobNumbers, "interviewing" | "atOffer" | "hired">;

export interface HiringNumbersProps {
  numbers: JobNumbers;
  jobs: EntityOption[];
}

export interface ReopenDialogProps {
  applicationId: string;
  name: string;
  /** The stage they were in; it wasn't always recorded. */
  cameFrom: ApplicationStatus | null;
}

export interface HiringLimitsFormProps {
  settings: HiringSettings;
}

export interface RecommendationInputProps {
  /** Null when nothing is picked yet; one from before the three choices ticks none of them. */
  defaultValue: Recommendation | null;
}

export interface InterviewPlaceProps {
  /** Starts the inputs' ids, for pages with more than one form. */
  id?: string;
  provider: MeetingProvider;
  onChange: (provider: MeetingProvider) => void;
}

export interface InterviewPlaceIconProps {
  provider: MeetingProvider;
  className?: string;
}

/** What someone may do in HR documents. */
export interface DocumentAccess {
  create: boolean;
  edit: boolean;
  delete: boolean;
  /** Admins can make and open admin-only folders and files. */
  admin: boolean;
}

export interface HrDocumentFileFieldProps {
  folderId: string;
  label: string;
  current?: string | null;
}

export interface DocumentFieldsProps {
  document: HrDocument | null;
  isAdmin: boolean;
  applicants: EntityOption[];
  jobs: EntityOption[];
}

export interface UploadDocumentDialogProps {
  folderId: string;
  folderName: string;
  isAdmin: boolean;
  applicants: EntityOption[];
  jobs: EntityOption[];
}

export interface DocumentDetailsDialogProps {
  document: HrDocument;
  isAdmin: boolean;
  applicants: EntityOption[];
  jobs: EntityOption[];
}

export interface ReplaceDocumentDialogProps {
  document: HrDocument;
}

export interface MoveDialogProps {
  action: FormAction;
  name: string;
  folders: SelectOption[];
  currentFolderId: string | null;
  /** Folders can go to the top level; files can't. */
  allowTop?: boolean;
}

export interface FolderDialogProps {
  /** The folder to edit; null makes a new one in `parentId`. */
  folder: HrFolder | null;
  parentId: string | null;
  isAdmin: boolean;
  departments: SelectOption[];
  jobs: EntityOption[];
}

export interface FolderCardProps {
  folder: HrFolder;
  access: DocumentAccess;
  folders: SelectOption[];
  departments: SelectOption[];
  jobs: EntityOption[];
}

export interface DocumentTableProps {
  documents: HrDocument[];
  access: DocumentAccess;
  folders: SelectOption[];
  applicants: EntityOption[];
  jobs: EntityOption[];
  /** Names each file's folder, for search results. */
  showFolder?: boolean;
  title: ReactNode;
  empty: ReactNode;
}

export interface DocumentSearchBarProps {
  q?: string;
  tag?: string;
  tags: string[];
  resetHref: string;
}

export interface EmailTemplateEditorProps {
  template: HrEmailTemplate;
  canEdit: boolean;
}

// --- WhatsApp and the interview queue ---------------------------------------------

/** Which opening WhatsApp message to start from. */
export type WhatsAppMessageKey = "general" | "awaiting" | "interview";

export interface WhatsAppButtonProps {
  applicationId: string;
  name: string;
  /** The number as the candidate typed it. */
  phone: string;
  /** The country code a number typed without one is read in. */
  country: string;
  message: string;
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export interface AwaitingInterviewRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  job_title: string;
  job_location: string | null;
  department_name: string | null;
  department_color: string | null;
  waiting_since: Date;
  rounds_done: number;
}

/** An applicant in the Interviewing stage with no interview booked. */
export interface AwaitingInterview {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  jobTitle: string;
  jobLocation: string | null;
  departmentName: string | null;
  departmentColor: DepartmentColor | null;
  /** When they were moved to Interviewing. */
  waitingSince: Date;
  /** Interviews already done, so the next one is round `roundsDone + 1`. */
  roundsDone: number;
}

export interface AwaitingInterviewListProps {
  candidates: AwaitingInterview[];
  canSchedule: boolean;
  canContact: boolean;
  /** The company and sender names the WhatsApp message is signed with. */
  company: string;
  sender: string;
}
