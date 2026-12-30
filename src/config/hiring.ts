import type { InterviewMode, RemovalReason, DepartmentColorClasses, HiringProgressConfig, JobStatusChangeConfig, JobStatusConfig, MeetingProviderConfig, WhatsAppMessageKey } from "@/types/hiring";
import type {
  ApplicationSource,
  ConfirmationStatus,
  DepartmentColor,
  DocumentVisibility,
  HiringProgress,
  InterviewStatus,
  InterviewType,
  InterviewView,
  JobStatus,
  JobStatusChange,
  MeetingProvider,
  FeedbackRating,
  OfferStatus,
  Recommendation,
  RECOMMENDATION_CHOICES,
  StageLimit,
  SalaryCurrency,
  SalaryPeriod,
} from "@/types/models/hiring";
import type { UploadRules } from "@/types/services";
import type { BadgeTone } from "@/types/ui";

/** Each job status: its name, what it means, and its dot and chip. The label always sits beside the colour. */
export const jobStatuses: Record<JobStatus, JobStatusConfig> = {
  draft: {
    label: "Draft",
    hint: "Not on the site yet",
    dot: "bg-slate-400",
    chip: "bg-slate-400/10 text-slate-600 ring-slate-400/25 dark:text-slate-300",
  },
  open: {
    label: "Open",
    hint: "On Careers, taking applications",
    dot: "bg-emerald-400 shadow-[0_0_10px_var(--color-emerald-400)]",
    chip: "bg-emerald-400/10 text-emerald-700 ring-emerald-400/30 dark:text-emerald-300",
  },
  paused: {
    label: "Paused",
    hint: "Hidden for now, no new applications",
    dot: "bg-amber-400",
    chip: "bg-amber-400/10 text-amber-700 ring-amber-400/30 dark:text-amber-300",
  },
  closed: {
    label: "Closed",
    hint: "Filled or stopped; applicants kept",
    dot: "bg-ink-400",
    chip: "bg-ink-950/[0.04] text-ink-600 ring-ink-950/10",
  },
};

/** What each status change does: the jobs it applies to, where it takes them, and what to tell HR afterwards. */
export const jobStatusChanges: Record<JobStatusChange, JobStatusChangeConfig> = {
  publish: { label: "Publish", past: "published", from: ["draft"], to: "open", done: "Published. It’s on the Careers page now." },
  pause: { label: "Pause", past: "paused", from: ["open"], to: "paused", done: "Paused. It’s off the Careers page and takes no new applications." },
  close: { label: "Close", past: "closed", from: ["open", "paused"], to: "closed", done: "Closed. Its applicants and their history are kept." },
  reopen: { label: "Reopen", past: "reopened", from: ["paused", "closed"], to: "open", done: "Reopened. It’s back on the Careers page." },
};

/** Department colours: the dot and chip in lists, and the bar in the Overview's breakdown. */
export const departmentColors: Record<DepartmentColor, DepartmentColorClasses> = {
  cyan: { label: "Cyan", dot: "bg-cyan-400", chip: "bg-cyan-400/10 text-cyan-700 ring-cyan-400/30 dark:text-cyan-300" },
  teal: { label: "Teal", dot: "bg-teal-400", chip: "bg-teal-400/10 text-teal-700 ring-teal-400/30 dark:text-teal-300" },
  sky: { label: "Sky", dot: "bg-sky-400", chip: "bg-sky-400/10 text-sky-700 ring-sky-400/30 dark:text-sky-300" },
  violet: { label: "Violet", dot: "bg-violet-400", chip: "bg-violet-400/10 text-violet-700 ring-violet-400/30 dark:text-violet-300" },
  fuchsia: { label: "Fuchsia", dot: "bg-fuchsia-400", chip: "bg-fuchsia-400/10 text-fuchsia-700 ring-fuchsia-400/30 dark:text-fuchsia-300" },
  amber: { label: "Amber", dot: "bg-amber-400", chip: "bg-amber-400/10 text-amber-700 ring-amber-400/30 dark:text-amber-300" },
  rose: { label: "Rose", dot: "bg-rose-400", chip: "bg-rose-400/10 text-rose-700 ring-rose-400/30 dark:text-rose-300" },
  emerald: { label: "Emerald", dot: "bg-emerald-400", chip: "bg-emerald-400/10 text-emerald-700 ring-emerald-400/30 dark:text-emerald-300" },
  slate: { label: "Slate", dot: "bg-slate-400", chip: "bg-slate-400/10 text-slate-600 ring-slate-400/25 dark:text-slate-300" },
};

/** An open job's deadline counts as close within this many days. */
export const DEADLINE_SOON_DAYS = 7;

/** How long someone may wait at each step, in days, until HR saves other limits in Settings. */
export const defaultLimits: Record<StageLimit, number> = { review: 2, shortlisted: 2, waitlist: 14, interview: 5, offer: 3, feedback: 1 };

export const stageLimits: Record<StageLimit, { label: string; hint: string; max: number }> = {
  review: { label: "New", hint: "Until someone decides on a new application", max: 90 },
  shortlisted: { label: "Shortlisted", hint: "Until an interview is booked", max: 90 },
  waitlist: { label: "Waitlist", hint: "Until they are looked at again", max: 365 },
  interview: { label: "Each interview round", hint: "Until the next step after an interview", max: 90 },
  offer: { label: "Offer", hint: "Until they answer", max: 90 },
  feedback: { label: "Interview feedback", hint: "After the interview ends", max: 30 },
};

/** A sent offer is shown as ending soon within this many days. */
export const OFFER_ENDING_DAYS = 2;

/** An open job nobody has applied to for this many days is flagged as quiet. */
export const QUIET_JOB_DAYS = 14;

/** How many recent applicants and upcoming deadlines the Overview lists. */
export const OVERVIEW_LIST_SIZE = 5;

/** What pay is typed in. */
export const salaryCurrencies: Record<SalaryCurrency, string> = {
  GBP: "British pounds (£)",
  PKR: "Pakistani rupees (Rs)",
  USD: "US dollars ($)",
  EUR: "Euros (€)",
  AED: "UAE dirhams (AED)",
};

export const salaryPeriods: Record<SalaryPeriod, string> = { month: "per month", year: "per year" };

// --- Recruitment -----------------------------------------------------------------

/** Where candidates come from, as HR reads it. */
export const applicationSources: Record<ApplicationSource, string> = {
  careers: "Careers page",
  referral: "Referral",
  linkedin: "LinkedIn",
  job_board: "Job board",
  agency: "Agency",
  direct: "Direct approach",
  email: "Email",
  other: "Other",
};

export const offerStatuses: Record<OfferStatus, { label: string; hint: string; tone: BadgeTone }> = {
  draft: { label: "Waiting for approval", hint: "It can be sent once it is approved.", tone: "warning" },
  approved: { label: "Approved", hint: "Ready to send.", tone: "accent" },
  sent: { label: "Sent", hint: "Waiting for their answer.", tone: "accent" },
  accepted: { label: "Accepted", hint: "They said yes.", tone: "success" },
  declined: { label: "Declined", hint: "They said no.", tone: "danger" },
  expired: { label: "Expired", hint: "Its last day has passed.", tone: "neutral" },
};

/** A selected candidate's road to starting, in order. Declined sits last, off the main road. */
export const hiringProgressSteps: Record<HiringProgress, HiringProgressConfig> = {
  selected: { label: "Selected", hint: "Decided, no offer yet", tone: "neutral" },
  offer_pending: { label: "Offer pending", hint: "Offer being prepared", tone: "warning" },
  offer_sent: { label: "Offer sent", hint: "Waiting for their answer", tone: "accent" },
  offer_accepted: { label: "Offer accepted", hint: "Said yes; not started yet", tone: "success" },
  hired: { label: "Hired", hint: "Joined the team", tone: "success" },
  offer_declined: { label: "Offer declined", hint: "Said no", tone: "danger" },
};

// --- Interviews ------------------------------------------------------------------

export const interviewTypes: Record<InterviewType, string> = {
  screening: "Screening call",
  technical: "Technical",
  cultural: "Culture and values",
  portfolio: "Portfolio review",
  final: "Final",
  other: "Other",
};

/** What a form starts on when someone picks a way to meet. */
export const modeProviders: Record<InterviewMode, MeetingProvider> = { video: "google_meet", phone: "phone", on_site: "in_person" };

/** The three ways to meet. Video asks which service; the others are a place of their own. */
export const interviewModes: Record<InterviewMode, string> = { video: "Video", phone: "Phone", on_site: "On-site" };

/**
 * Where an interview happens: a link HR pastes, a call or an address. Cal.com makes its own link when its API is set up; no
 * other provider has a meeting created for it.
 */
export const meetingProviders: Record<MeetingProvider, MeetingProviderConfig> = {
  google_meet: { label: "Google Meet", placeholder: "https://meet.google.com/abc-defg-hij" },
  zoom: { label: "Zoom", placeholder: "https://zoom.us/j/…" },
  microsoft_teams: { label: "Microsoft Teams", placeholder: "https://teams.microsoft.com/l/meetup-join/…" },
  calcom: { label: "Cal.com", placeholder: "https://cal.com/…/your-video-link" },
  manual: { label: "Other link", placeholder: "https://…" },
  phone: { label: "Phone call", placeholder: "" },
  in_person: { label: "On-site", placeholder: "" },
};

export const interviewStatuses: Record<InterviewStatus, { label: string; tone: BadgeTone }> = {
  scheduled: { label: "Scheduled", tone: "accent" },
  rescheduled: { label: "Rescheduled", tone: "warning" },
  completed: { label: "Completed", tone: "success" },
  no_show: { label: "No show", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const confirmationStatuses: Record<ConfirmationStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Awaiting confirmation", tone: "warning" },
  confirmed: { label: "Confirmed", tone: "success" },
  declined: { label: "Asked for another time", tone: "danger" },
};

export const recommendations: Record<Recommendation, { label: string; tone: BadgeTone }> = {
  proceed: { label: "Proceed", tone: "success" },
  hire: { label: "Hire", tone: "success" },
  reject: { label: "Reject", tone: "danger" },
  strong_hire: { label: "Strong hire", tone: "success" },
  consider: { label: "Consider", tone: "warning" },
  no_hire: { label: "No hire", tone: "danger" },
};

/** What each choice means, beside it on the form. */
export const recommendationHints: Record<(typeof RECOMMENDATION_CHOICES)[number], string> = {
  proceed: "Book the next round",
  hire: "Ready for an offer",
  reject: "Not for this role",
};

export const feedbackRatings: Record<FeedbackRating, string> = { technical: "Technical", communication: "Communication", roleFit: "Fit for the role" };

/** The Interviews workspace's tabs, with what each lists. */
export const interviewViews: Record<InterviewView, { label: string; empty: string }> = {
  upcoming: { label: "Upcoming", empty: "No interviews coming up. Schedule one from a shortlisted candidate." },
  today: { label: "Today", empty: "No interviews today." },
  awaiting: { label: "Awaiting confirmation", empty: "Every upcoming interview is confirmed." },
  feedback: { label: "Feedback pending", empty: "All feedback is in, and every finished interview is marked as done." },
  completed: { label: "Completed", empty: "No completed interviews yet." },
  cancelled: { label: "Cancelled", empty: "No cancelled interviews." },
};

/** Interview lengths the wizard offers, in minutes. */
export const INTERVIEW_DURATIONS = [15, 30, 45, 60, 90, 120] as const;

/** The hours offered when booking several interviews without Cal.com, on the clocks of the interviews' zone. */
export const INTERVIEW_HOURS = { from: "08:00", to: "20:00" } as const;

/** Zones the wizard offers first; any other IANA zone can still be typed. */
export const INTERVIEW_TIME_ZONES = ["Europe/London", "Asia/Karachi", "Europe/Dublin", "Europe/Berlin", "America/New_York", "Asia/Dubai", "UTC"] as const;

/** The day reminder goes out within this many hours of the start, the hour reminder within this many minutes. */
export const REMINDER_DAY_HOURS = 24;
export const REMINDER_HOUR_MINUTES = 75;

/** How long the candidate's confirm link keeps working after the interview. */
export const CONFIRMATION_LINK_GRACE_HOURS = 12;

// --- HR documents ----------------------------------------------------------------

export const documentVisibilities: Record<DocumentVisibility, { label: string; hint: string }> = {
  hr_only: { label: "HR", hint: "Anyone with HR documents access" },
  admin_only: { label: "Admins only", hint: "Only admins, even within HR" },
  interviewer_limited: { label: "HR and interviewers", hint: "Also the interviewers of the candidate it belongs to" },
};

export const HR_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

/** What HR documents take: the brief's types, up to 25 MB each (the private bucket allows 50). */
export const HR_DOCUMENT_RULES: UploadRules = {
  types: HR_DOCUMENT_MIME_TYPES,
  maxBytes: 25 * 1024 * 1024,
  kinds: "PDF, Word, Excel, PNG, JPG or WebP files",
};

/** Files that open in the preview: PDFs and images. Office files download. */
export const PREVIEWABLE_TYPES: readonly string[] = ["application/pdf", "image/png", "image/jpeg", "image/webp"];

/** What the HR file picker offers; the rules are checked again before and after upload. */
export const HR_DOCUMENT_ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.webp";

/** Why someone can be removed for good. `log` is what the activity log says. */
export const removalReasons: Record<RemovalReason, { label: string; log: string }> = {
  asked: { label: "They asked us to remove their details", log: "they asked us to" },
  mistake: { label: "It’s a mistake, such as a test entry", log: "a mistake or test entry" },
};

// --- WhatsApp ----------------------------------------------------------------------

/** The country code for a number typed without one, when the job's location doesn't name a country below. */
export const DEFAULT_WHATSAPP_COUNTRY = "44";

/** Places that name a country, with its calling code and its two letters. The first match wins. */
export const locationCountries: readonly { pattern: RegExp; code: string; country: string }[] = [
  { pattern: /pakistan|karachi|lahore|islamabad|rawalpindi|faisalabad|peshawar|multan/i, code: "92", country: "PK" },
  { pattern: /united kingdom|\buk\b|england|scotland|wales|london|manchester|birmingham|coventry/i, code: "44", country: "GB" },
];

/**
 * The opening WhatsApp messages, filled like the candidate emails. They open in HR's own WhatsApp, to change and
 * send there; nothing is sent from the server.
 */
export const whatsappMessages: Record<WhatsAppMessageKey, string> = {
  general: "Hi {{first_name}}, this is {{sender_name}} from {{company}} about your application for {{job_title}}.",
  awaiting:
    "Hi {{first_name}}, this is {{sender_name}} from {{company}}. Thank you for applying for {{job_title}}: we would like to invite you to an interview. Which days and times suit you this week?",
  interview:
    "Hi {{first_name}}, this is {{sender_name}} from {{company}}.\n\nYour {{interview_title}} for {{job_title}} is on {{interview_date}}, {{interview_time}} ({{time_zone}}).\nWhere: {{meeting_link}}",
};

export const candidateLinkLabels = { location: "location", linkedin: "LinkedIn link", github: "GitHub link" } as const;
