export const CONTACT_ENQUIRIES_TABLE = "contact_enquiries";
export const JOB_APPLICATIONS_TABLE = "job_applications";

export type EnquiryStatus = "new" | "handled";
export type ApplicationStatus = "new" | "reviewed";

export interface EnquiryRow {
  id: string;
  name: string;
  email: string;
  service_id: string | null;
  service_label: string | null;
  message: string;
  status: EnquiryStatus;
  handled_by: string | null;
  handled_at: Date | null;
  created_at: Date;
  handled_by_name?: string | null;
}

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  serviceLabel: string | null;
  message: string;
  status: EnquiryStatus;
  handledAt: Date | null;
  handledByName: string | null;
  createdAt: Date;
}

export const toEnquiry = (row: EnquiryRow): Enquiry => ({
  id: row.id,
  name: row.name,
  email: row.email,
  serviceLabel: row.service_label,
  message: row.message,
  status: row.status,
  handledAt: row.handled_at,
  handledByName: row.handled_by_name ?? null,
  createdAt: row.created_at,
});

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
  reviewed_at: Date | null;
  created_at: Date;
  reviewed_by_name?: string | null;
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
  reviewedAt: Date | null;
  reviewedByName: string | null;
  createdAt: Date;
}

export const toApplication = (row: ApplicationRow): Application => ({
  id: row.id,
  jobId: row.job_id,
  jobTitle: row.job_title,
  name: row.name,
  email: row.email,
  phone: row.phone,
  portfolioUrl: row.portfolio_url,
  coverLetter: row.cover_letter,
  cvPath: row.cv_path,
  cvFilename: row.cv_filename,
  status: row.status,
  reviewedAt: row.reviewed_at,
  reviewedByName: row.reviewed_by_name ?? null,
  createdAt: row.created_at,
});
