import type { ApplicationStatus } from "@/types/models/inbox";

export const DEPARTMENT_COLORS = ["cyan", "teal", "sky", "violet", "fuchsia", "amber", "rose", "emerald", "slate"] as const;

/** A department's colour: its chip in the admin and its share in the Overview's breakdown. */
export type DepartmentColor = (typeof DEPARTMENT_COLORS)[number];

export const JOB_STATUSES = ["draft", "open", "paused", "closed"] as const;

/** Where a job opening is. Only open jobs are on the Careers page and take applications. */
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_CHANGES = ["publish", "pause", "close", "reopen"] as const;

/** What HR can do to a job's status: publish a draft, pause or close an open job, reopen a paused or closed one. */
export type JobStatusChange = (typeof JOB_STATUS_CHANGES)[number];

export interface DepartmentRow {
  id: string;
  name: string;
  slug: string;
  color: string;
  active: boolean;
  created_at: Date;
  job_count?: number;
  open_job_count?: number;
  applicant_count?: number;
}

export interface Department {
  id: string;
  name: string;
  slug: string;
  color: DepartmentColor;
  /** Switched-off departments stay on their jobs but can't be picked for a job. */
  active: boolean;
  jobCount: number;
  openJobCount: number;
  applicantCount: number;
  createdAt: Date;
}

/** One department on the Overview: its open jobs and where its applicants are. */
export interface DepartmentHiring {
  id: string;
  name: string;
  color: DepartmentColor;
  openJobs: number;
  applicants: number;
  newApplicants: number;
  interviewing: number;
  selected: number;
}

/** The jobs half of the Overview. */
/** Currencies pay can be in. */
export const SALARY_CURRENCIES = ["GBP", "PKR", "USD", "EUR", "AED"] as const;

export type SalaryCurrency = (typeof SALARY_CURRENCIES)[number];

export const SALARY_PERIODS = ["month", "year"] as const;

export type SalaryPeriod = (typeof SALARY_PERIODS)[number];

export interface JobOverview {
  open: number;
  draft: number;
  paused: number;
  closed: number;
  openPositions: number;
  /** Open jobs whose deadline is within the next week. */
  closingSoon: number;
  /** Open jobs whose deadline has passed, so the Careers page no longer lists them. */
  deadlinePassed: number;
  /** Open for two weeks or more and nobody has applied. */
  quiet: number;
  /** Open, with every position filled. */
  filled: number;
  /** Drafts waiting for their hiring manager’s yes. */
  toApprove: number;
}

/** The applicants half of the Overview. */
export interface ApplicantOverview {
  total: number;
  new: number;
  shortlisted: number;
  waitlist: number;
  interviewing: number;
  selected: number;
  rejected: number;
  talent_pool: number;
  withdrawn: number;
  /** New applications past the review limit. */
  waiting: number;
  /** Everyone past their stage’s time limit. */
  late: number;
  /** Sent offers that run out soon. */
  offersEnding: number;
  /** New, with a score. */
  ready: number;
  /** New, with no score and none on its way. */
  unread: number;
  /** Shortlisted with nothing booked. */
  toBook: number;
  thisWeek: number;
  lastWeek: number;
}

// --- Recruitment -----------------------------------------------------------------

/** By score, from the highest or the lowest, or by when they applied. */
export const APPLICANT_SORTS = ["match", "match-low", "newest"] as const;

export type ApplicantSort = (typeof APPLICANT_SORTS)[number];

export const APPLICATION_SOURCES = ["careers", "referral", "linkedin", "job_board", "agency", "direct", "email", "other"] as const;

/** Where a candidate came from. Careers page applications start as "careers"; HR can correct it. */
export type ApplicationSource = (typeof APPLICATION_SOURCES)[number];

export const HIRING_PROGRESS = ["selected", "offer_pending", "offer_sent", "offer_accepted", "hired", "offer_declined"] as const;

/** How far a selected candidate has got towards starting. Kept apart from the stage: selected is not hired. */
export type HiringProgress = (typeof HIRING_PROGRESS)[number];

export const HR_EMAIL_TEMPLATE_KEYS = [
  "application_received",
  "shortlisted",
  "rejection",
  "offer",
  "interview_invitation",
  "interview_rescheduled",
  "interview_cancelled",
  "interview_reminder",
  "waitlist",
  "talent_pool",
  "withdrawn",
  "welcome",
] as const;

/** A candidate email with a saved wording that HR can change in Hiring › Settings. */
export type HrEmailTemplateKey = (typeof HR_EMAIL_TEMPLATE_KEYS)[number];

/** The templates HR picks from when writing to a candidate; interview emails are sent from the interview. */
export const CANDIDATE_EMAIL_KEYS = ["shortlisted", "waitlist", "offer", "welcome", "rejection", "talent_pool", "withdrawn"] as const;

export type CandidateEmailKey = (typeof CANDIDATE_EMAIL_KEYS)[number];

export interface HrEmailTemplateRow {
  key: HrEmailTemplateKey;
  subject: string;
  body: string;
  updated_at: Date;
  updated_by_name: string | null;
}

/** A template as HR sees it: the saved wording, or the built-in one when nothing is saved. */
export interface HrEmailTemplate {
  key: HrEmailTemplateKey;
  subject: string;
  body: string;
  /** False while it is the built-in wording. */
  customised: boolean;
  updatedAt: Date | null;
  updatedByName: string | null;
}

// --- CV screening ----------------------------------------------------------------

export const SCREENING_PARTS = ["required", "experience", "preferred", "portfolio", "qualifications"] as const;

/** A part of a CV match, each with its own weight. */
export type ScreeningPart = (typeof SCREENING_PARTS)[number];

/** How much each part counts, in percent: 100 in all. */
export type ScreeningWeights = Record<ScreeningPart, number>;

/** What CVs for a job are compared with. */
export interface ScreeningCriteria {
  requiredSkills: string[];
  preferredSkills: string[];
  minExperienceYears: number | null;
  /** Required by the job; the qualifications are only preferred. */
  certifications: string[];
  qualifications: string[];
  portfolio: string[];
}

/** A job's question as it was worded when someone applied, and what they answered. */
export interface ScreeningAnswer {
  question: string;
  answer: string;
}

// --- Interviews ------------------------------------------------------------------

export const INTERVIEW_TYPES = ["screening", "technical", "cultural", "portfolio", "final", "other"] as const;

export type InterviewType = (typeof INTERVIEW_TYPES)[number];

export const MEETING_PROVIDERS = ["google_meet", "zoom", "microsoft_teams", "calcom", "manual", "phone", "in_person"] as const;

/** Where an interview happens: a video link, a phone call or an address. */
export type MeetingProvider = (typeof MEETING_PROVIDERS)[number];

export const INTERVIEW_STATUSES = ["scheduled", "rescheduled", "completed", "no_show", "cancelled"] as const;

/** Scheduled and rescheduled are both still to come; rescheduled says the time moved. No show: the candidate didn’t turn up. */
export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number];

export const CONFIRMATION_STATUSES = ["pending", "confirmed", "declined"] as const;

export type ConfirmationStatus = (typeof CONFIRMATION_STATUSES)[number];

/** What an interviewer picks from. */
export const RECOMMENDATION_CHOICES = ["proceed", "hire", "reject"] as const;

/** With the ones from before those three, which earlier feedback keeps. */
export const RECOMMENDATIONS = [...RECOMMENDATION_CHOICES, "strong_hire", "consider", "no_hire"] as const;

export type Recommendation = (typeof RECOMMENDATIONS)[number];

export const INTERVIEW_VIEWS = ["upcoming", "today", "awaiting", "feedback", "completed", "cancelled"] as const;

/** The Interviews workspace's tabs. */
export type InterviewView = (typeof INTERVIEW_VIEWS)[number];

export interface InterviewRow {
  id: string;
  application_id: string;
  job_id: string | null;
  title: string;
  interview_type: InterviewType;
  round_number: number;
  starts_at: Date;
  ends_at: Date;
  time_zone: string;
  meeting_provider: MeetingProvider;
  meeting_url: string | null;
  location: string | null;
  cal_booking_uid: string | null;
  status: InterviewStatus;
  confirmation_status: ConfirmationStatus;
  confirmed_at: Date | null;
  candidate_instructions: string | null;
  internal_notes: string | null;
  cancel_reason: string | null;
  round_reason: string | null;
  email_sent_at: Date | null;
  completed_at: Date | null;
  cancelled_at: Date | null;
  created_at: Date;
  candidate_name: string;
  candidate_email: string;
  candidate_phone: string | null;
  job_location: string | null;
  application_status: ApplicationStatus;
  job_title: string;
  department_name: string | null;
  department_color: string | null;
  participants: InterviewParticipant[] | null;
  feedback_count: number;
  last_email_status: "sent" | "failed" | null;
  last_email_id: string | null;
}

/** An interviewer on an interview, and whether they have left their feedback. */
export interface InterviewParticipant {
  id: string;
  name: string;
  submitted: boolean;
}

export interface Interview {
  id: string;
  applicationId: string;
  jobId: string | null;
  title: string;
  type: InterviewType;
  round: number;
  startsAt: Date;
  endsAt: Date;
  timeZone: string;
  provider: MeetingProvider;
  meetingUrl: string | null;
  location: string | null;
  /** Booked on Cal.com from here: it made the link, and moving or cancelling goes through it. */
  calBooked: boolean;
  status: InterviewStatus;
  confirmation: ConfirmationStatus;
  confirmedAt: Date | null;
  candidateInstructions: string | null;
  internalNotes: string | null;
  cancelReason: string | null;
  /** Why this round was booked without the go-ahead from the one before. */
  roundReason: string | null;
  emailSentAt: Date | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string | null;
  /** The job's location, which says which country a phone number without a code is in. */
  jobLocation: string | null;
  applicationStatus: ApplicationStatus;
  jobTitle: string;
  departmentName: string | null;
  departmentColor: DepartmentColor | null;
  participants: InterviewParticipant[];
  feedbackCount: number;
  /** The newest email about it: whether it went, so a failed one can be sent again. */
  lastEmailStatus: "sent" | "failed" | null;
  lastEmailId: string | null;
}

export const FEEDBACK_RATINGS = ["technical", "communication", "roleFit"] as const;

export type FeedbackRating = (typeof FEEDBACK_RATINGS)[number];

export interface InterviewFeedbackRow {
  id: string;
  interview_id: string;
  /** Null once their account is deleted; the name stays. */
  interviewer_id: string | null;
  interviewer_name: string | null;
  rating: number;
  technical: string | null;
  communication: string | null;
  role_fit: string | null;
  comments: string | null;
  strengths: string | null;
  concerns: string | null;
  recommendation: Recommendation;
  submitted_at: Date;
  updated_at: Date;
  interview_title?: string;
  round_number?: number;
}

export interface InterviewFeedback {
  id: string;
  interviewId: string;
  interviewerId: string | null;
  interviewerName: string | null;
  /** The average of the three ratings, or the one rating earlier feedback gave. */
  rating: number;
  /** Out of 5, in half points; null on earlier feedback. */
  ratings: Record<FeedbackRating, number> | null;
  comments: string | null;
  strengths: string | null;
  concerns: string | null;
  recommendation: Recommendation;
  submittedAt: Date;
  updatedAt: Date;
  interviewTitle: string | null;
  round: number | null;
}

/** Another interview at the same time for one of the same people. */
export interface InterviewConflict {
  id: string;
  title: string;
  candidateName: string;
  startsAt: Date;
  endsAt: Date;
  /** Who is double-booked: interviewer names, or the candidate. */
  people: string[];
}

// --- HR documents ----------------------------------------------------------------

export const DOCUMENT_VISIBILITIES = ["hr_only", "admin_only", "interviewer_limited"] as const;

/** Who can open a folder or file: HR documents access, admins only, or HR plus the candidate's interviewers. */
export type DocumentVisibility = (typeof DOCUMENT_VISIBILITIES)[number];

export interface HrFolderRow {
  id: string;
  parent_id: string | null;
  name: string;
  department_id: string | null;
  department_name: string | null;
  job_id: string | null;
  job_title: string | null;
  visibility: DocumentVisibility;
  created_at: Date;
  updated_at: Date;
  folder_count?: number;
  document_count?: number;
}

export interface HrFolder {
  id: string;
  parentId: string | null;
  name: string;
  departmentId: string | null;
  departmentName: string | null;
  jobId: string | null;
  jobTitle: string | null;
  visibility: DocumentVisibility;
  createdAt: Date;
  updatedAt: Date;
  folderCount: number;
  documentCount: number;
}

export interface HrDocumentRow {
  id: string;
  folder_id: string;
  folder_name?: string;
  storage_path: string;
  filename: string;
  mime_type: string;
  size_bytes: string | number;
  application_id: string | null;
  candidate_name: string | null;
  job_id: string | null;
  job_title: string | null;
  tags: string[];
  visibility: DocumentVisibility;
  uploaded_by_name: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface HrDocument {
  id: string;
  folderId: string;
  folderName: string | null;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  applicationId: string | null;
  candidateName: string | null;
  jobId: string | null;
  jobTitle: string | null;
  tags: string[];
  visibility: DocumentVisibility;
  uploadedByName: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** A step up the folder path, for breadcrumbs. */
export interface FolderCrumb {
  id: string;
  name: string;
}

// --- Offers and time limits --------------------------------------------------------

export const OFFER_STATUSES = ["draft", "approved", "sent", "accepted", "declined", "expired"] as const;

/** A draft waits for approval; only an approved offer can be sent. */
export type OfferStatus = (typeof OFFER_STATUSES)[number];

export interface OfferRow {
  id: string;
  application_id: string;
  status: OfferStatus;
  salary: number;
  currency: SalaryCurrency;
  period: SalaryPeriod;
  joining_date: string | null;
  expires_on: string;
  note: string | null;
  decline_reason: string | null;
  created_by_name: string | null;
  approved_by_name: string | null;
  approved_at: Date | null;
  sent_at: Date | null;
  answered_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface OfferPay {
  salary: number;
  currency: SalaryCurrency;
  period: SalaryPeriod;
}

export interface Offer {
  id: string;
  applicationId: string;
  status: OfferStatus;
  /** Null for anyone who may not see salaries: only an admin, HR and the job’s hiring manager do. */
  pay: OfferPay | null;
  /** Days, as yyyy-mm-dd. */
  joiningDate: string | null;
  expiresOn: string;
  note: string | null;
  declineReason: string | null;
  createdByName: string | null;
  approvedByName: string | null;
  approvedAt: Date | null;
  sentAt: Date | null;
  answeredAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export const STAGE_LIMITS = ["review", "shortlisted", "waitlist", "interview", "offer", "feedback"] as const;

export type StageLimit = (typeof STAGE_LIMITS)[number];

export interface HiringSettings {
  /** Days someone may wait at each step before they are shown as late. */
  limits: Record<StageLimit, number>;
  /** A draft job needs its hiring manager’s approval before it goes live. */
  jobApproval: boolean;
}
