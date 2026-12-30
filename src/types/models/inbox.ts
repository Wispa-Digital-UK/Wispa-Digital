import type { ApplicationSource, DepartmentColor, HiringProgress, ScreeningAnswer } from "@/types/models/hiring";
import type { Suggestion } from "@/types/models/scoring";

export const ENQUIRY_STATUSES = ["new", "in_progress", "replied", "closed", "spam"] as const;

/** Where an enquiry is: new, being worked on, answered, done, or junk. */
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const ENQUIRY_SOURCES = ["contact_form", "quote"] as const;

/** Which public form sent an enquiry: the contact page, or the home page's quote request. */
export type EnquirySource = (typeof ENQUIRY_SOURCES)[number];

export const APPLICATION_STATUSES = ["new", "shortlisted", "waitlist", "interviewing", "selected", "rejected", "talent_pool", "withdrawn"] as const;

/** Where an applicant is in hiring; each status is a column on the board. */
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export interface EnquiryRow {
  id: string;
  name: string;
  email: string;
  service_id: string | null;
  service_label: string | null;
  company: string | null;
  website: string | null;
  timing: string | null;
  starting_point: string | null;
  engagement: string | null;
  budget: string | null;
  message: string;
  phone: string | null;
  source: string;
  status: EnquiryStatus;
  status_changed_by: string | null;
  status_changed_at: Date | null;
  assigned_to: string | null;
  lead_id: string | null;
  screen_note: string | null;
  reference: string;
  created_at: Date;
  status_changed_by_name?: string | null;
  assigned_to_name?: string | null;
}

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  serviceLabel: string | null;
  company: string | null;
  website: string | null;
  timing: string | null;
  /** Quote requests: the card picked above the form, and the tab it was on. */
  startingPoint: string | null;
  engagement: string | null;
  budget: string | null;
  message: string;
  phone: string | null;
  source: string;
  status: EnquiryStatus;
  statusChangedAt: Date | null;
  statusChangedByName: string | null;
  assignedTo: string | null;
  assignedToName: string | null;
  leadId: string | null;
  /** Why the screen filed it as a sales pitch; null for everything it let through. */
  screenNote: string | null;
  /** ENQ-2026-0001: the number the sender was given in their confirmation email. */
  reference: string;
  createdAt: Date;
}

export interface ApplicationRow {
  id: string;
  job_id: string | null;
  job_title: string;
  name: string;
  email: string;
  phone: string | null;
  portfolio_url: string | null;
  location: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  cover_letter: string | null;
  cv_path: string | null;
  cv_filename: string | null;
  status: ApplicationStatus;
  rating: number | null;
  status_changed_at: Date | null;
  created_at: Date;
  source: ApplicationSource;
  shortlisted_at: Date | null;
  selected_at: Date | null;
  rejected_at: Date | null;
  rejected_from: ApplicationStatus | null;
  rejection_reason: string | null;
  hiring_progress: HiringProgress | null;
  hiring_progress_at: Date | null;
  hired_at: Date | null;
  withdrawn_at: Date | null;
  withdrawn_from: ApplicationStatus | null;
  keep_until_day?: string | null;
  joined_to: string | null;
  archived_at?: Date | null;
  archived_by_name?: string | null;
  copied_from: string | null;
  rejection_email_id: string | null;
  screening_answers: ScreeningAnswer[];
  status_changed_by_name?: string | null;
  note_count?: number;
  department_id?: string | null;
  department_name?: string | null;
  department_color?: string | null;
  job_location?: string | null;
  rejection_email_status?: "sent" | "failed" | null;
  rejection_emailed_at?: Date | null;
  score?: number | null;
  suggestion?: Suggestion | null;
  old_scoring?: boolean | null;
  checking?: boolean;
  interview_round?: number | null;
}

export interface Application {
  id: string;
  jobId: string | null;
  jobTitle: string;
  name: string;
  email: string;
  phone: string | null;
  portfolioUrl: string | null;
  /** These three: null when not given, so the CV's are shown; empty when HR says there is none. */
  location: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  coverLetter: string | null;
  /** What they answered to the job's own questions. */
  screeningAnswers: ScreeningAnswer[];
  cvPath: string | null;
  cvFilename: string | null;
  status: ApplicationStatus;
  rating: number | null;
  statusChangedAt: Date | null;
  statusChangedByName: string | null;
  noteCount: number;
  createdAt: Date;
  source: ApplicationSource;
  /** When the current or a past decision was made; earlier stages from before these were kept are empty. */
  shortlistedAt: Date | null;
  selectedAt: Date | null;
  rejectedAt: Date | null;
  /** The stage a rejected applicant had reached, where reopening puts them back. */
  rejectedFrom: ApplicationStatus | null;
  /** Internal only: never shown or sent to the candidate. */
  rejectionReason: string | null;
  hiringProgress: HiringProgress | null;
  hiringProgressAt: Date | null;
  hiredAt: Date | null;
  withdrawnAt: Date | null;
  withdrawnFrom: ApplicationStatus | null;
  /** The day (yyyy-mm-dd) until which someone in the Talent Pool agreed that we keep their details; null when nobody asked. */
  keepUntil: string | null;
  /** The earlier application this one was made from, for someone taken out of the Talent Pool. */
  copiedFrom: string | null;
  /** The application this one was joined to: the same person, for the same job. */
  joinedTo: string | null;
  /** When they were taken off the lists; null for everyone still on them. */
  archivedAt: Date | null;
  archivedByName: string | null;
  departmentId: string | null;
  departmentName: string | null;
  departmentColor: DepartmentColor | null;
  /** The job's location, which says which country a phone number without a code is in. */
  jobLocation: string | null;
  /** The rejection email, once HR has sent it: whether it went. */
  rejectionEmailId: string | null;
  rejectionEmailStatus: "sent" | "failed" | null;
  rejectionEmailedAt: Date | null;
  /** Out of 100; null until their CV is checked. */
  score: number | null;
  /** What the check suggests for them now. A person decides. */
  suggestion: Suggestion | null;
  /** Scored before their job had a scoring setup. */
  oldScoring: boolean;
  /** Their CV is in the queue. */
  checking: boolean;
  /** The newest interview round; null before the first. */
  round: number | null;
}

/** A file a visitor attached to an enquiry, kept in the private bucket. */
export interface EnquiryAttachmentRow {
  id: string;
  enquiry_id: string;
  path: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  created_at: Date;
}

export interface EnquiryAttachment {
  id: string;
  enquiryId: string;
  path: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: Date;
}

/** A dated team note on an applicant, a lead or an enquiry. */
export interface RecordNoteRow {
  id: string;
  author_id: string | null;
  body: string;
  created_at: Date;
  author_name: string | null;
}

export interface RecordNote {
  id: string;
  authorId: string | null;
  body: string;
  authorName: string | null;
  createdAt: Date;
}
