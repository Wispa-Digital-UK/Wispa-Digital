export const ENQUIRY_STATUSES = ["new", "in_progress", "replied", "closed", "spam"] as const;

/** Where an enquiry is: new, being worked on, answered, done, or junk. */
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const APPLICATION_STATUSES = ["new", "shortlisted", "interviewing", "selected", "rejected"] as const;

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
  message: string;
  phone: string | null;
  source: string;
  status: EnquiryStatus;
  status_changed_by: string | null;
  status_changed_at: Date | null;
  assigned_to: string | null;
  lead_id: string | null;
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
  message: string;
  phone: string | null;
  source: string;
  status: EnquiryStatus;
  statusChangedAt: Date | null;
  statusChangedByName: string | null;
  assignedTo: string | null;
  assignedToName: string | null;
  leadId: string | null;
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
  cover_letter: string | null;
  cv_path: string | null;
  cv_filename: string | null;
  status: ApplicationStatus;
  rating: number | null;
  status_changed_at: Date | null;
  created_at: Date;
  status_changed_by_name?: string | null;
  note_count?: number;
}

export interface Application {
  id: string;
  jobId: string | null;
  jobTitle: string;
  name: string;
  email: string;
  phone: string | null;
  portfolioUrl: string | null;
  coverLetter: string | null;
  cvPath: string | null;
  cvFilename: string | null;
  status: ApplicationStatus;
  rating: number | null;
  statusChangedAt: Date | null;
  statusChangedByName: string | null;
  noteCount: number;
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
