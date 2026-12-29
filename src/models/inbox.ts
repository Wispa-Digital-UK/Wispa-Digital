import type { DepartmentColor } from "@/types/models/hiring";
import type {
  Application,
  ApplicationRow,
  Enquiry,
  EnquiryAttachment,
  EnquiryAttachmentRow,
  EnquiryRow,
  RecordNote,
  RecordNoteRow,
} from "@/types/models/inbox";

export const CONTACT_ENQUIRIES_TABLE = "contact_enquiries";
export const JOB_APPLICATIONS_TABLE = "job_applications";
export const APPLICATION_NOTES_TABLE = "application_notes";
export const ENQUIRY_NOTES_TABLE = "enquiry_notes";
export const ENQUIRY_ATTACHMENTS_TABLE = "enquiry_attachments";

export const toEnquiry = (row: EnquiryRow): Enquiry => ({
  id: row.id,
  name: row.name,
  email: row.email,
  serviceLabel: row.service_label,
  company: row.company,
  website: row.website,
  timing: row.timing,
  startingPoint: row.starting_point,
  engagement: row.engagement,
  budget: row.budget,
  message: row.message,
  phone: row.phone,
  source: row.source,
  status: row.status,
  statusChangedAt: row.status_changed_at,
  statusChangedByName: row.status_changed_by_name ?? null,
  assignedTo: row.assigned_to,
  assignedToName: row.assigned_to_name ?? null,
  leadId: row.lead_id,
  screenNote: row.screen_note ?? null,
  reference: row.reference,
  createdAt: row.created_at,
});

export const toApplication = (row: ApplicationRow): Application => ({
  id: row.id,
  jobId: row.job_id,
  jobTitle: row.job_title,
  name: row.name,
  email: row.email,
  phone: row.phone,
  portfolioUrl: row.portfolio_url,
  location: row.location ?? null,
  linkedinUrl: row.linkedin_url ?? null,
  githubUrl: row.github_url ?? null,
  coverLetter: row.cover_letter,
  screeningAnswers: row.screening_answers ?? [],
  cvPath: row.cv_path,
  cvFilename: row.cv_filename,
  status: row.status,
  rating: row.rating,
  statusChangedAt: row.status_changed_at,
  statusChangedByName: row.status_changed_by_name ?? null,
  noteCount: row.note_count ?? 0,
  createdAt: row.created_at,
  source: row.source ?? "careers",
  shortlistedAt: row.shortlisted_at ?? null,
  selectedAt: row.selected_at ?? null,
  rejectedAt: row.rejected_at ?? null,
  rejectedFrom: row.rejected_from ?? null,
  rejectionReason: row.rejection_reason ?? null,
  hiringProgress: row.hiring_progress ?? null,
  hiringProgressAt: row.hiring_progress_at ?? null,
  hiredAt: row.hired_at ?? null,
  withdrawnAt: row.withdrawn_at ?? null,
  withdrawnFrom: row.withdrawn_from ?? null,
  keepUntil: row.keep_until_day ?? null,
  joinedTo: row.joined_to,
  copiedFrom: row.copied_from ?? null,
  departmentId: row.department_id ?? null,
  departmentName: row.department_name ?? null,
  departmentColor: (row.department_color as DepartmentColor | null | undefined) ?? null,
  jobLocation: row.job_location ?? null,
  rejectionEmailId: row.rejection_email_id ?? null,
  rejectionEmailStatus: row.rejection_email_status ?? null,
  rejectionEmailedAt: row.rejection_emailed_at ?? null,
  score: row.score ?? null,
  suggestion: row.suggestion ?? null,
  oldScoring: row.old_scoring ?? false,
  checking: row.checking ?? false,
  round: row.interview_round ?? null,
});

export const toRecordNote = (row: RecordNoteRow): RecordNote => ({
  id: row.id,
  authorId: row.author_id,
  body: row.body,
  authorName: row.author_name,
  createdAt: row.created_at,
});

export const toEnquiryAttachment = (row: EnquiryAttachmentRow): EnquiryAttachment => ({
  id: row.id,
  enquiryId: row.enquiry_id,
  path: row.path,
  filename: row.filename,
  mimeType: row.mime_type,
  sizeBytes: row.size_bytes,
  createdAt: row.created_at,
});
