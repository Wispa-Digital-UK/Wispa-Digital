import { averageRating } from "@/lib/feedback";
import type {
  Department,
  DepartmentColor,
  DepartmentRow,
  HrDocument,
  HrDocumentRow,
  HrFolder,
  HrFolderRow,
  Interview,
  InterviewFeedback,
  InterviewFeedbackRow,
  InterviewRow,
  Offer,
  OfferRow,
} from "@/types/models/hiring";

export const DEPARTMENTS_TABLE = "departments";
export const INTERVIEWS_TABLE = "interviews";
export const INTERVIEW_PARTICIPANTS_TABLE = "interview_participants";
export const INTERVIEW_FEEDBACK_TABLE = "interview_feedback";
export const HR_EMAIL_TEMPLATES_TABLE = "hr_email_templates";
export const HR_FOLDERS_TABLE = "hr_document_folders";
export const HR_DOCUMENTS_TABLE = "hr_documents";
export const OFFERS_TABLE = "offers";
export const APPLICANT_MATCHES_TABLE = "applicant_matches";
export const HIRING_SETTINGS_TABLE = "hiring_settings";
export const JOB_SCREENING_TABLE = "job_screening";
export const JOB_SCREENING_CRITERIA_TABLE = "job_screening_criteria";
export const JOB_SCORING_TABLE = "job_scoring";

export const toDepartment = (row: DepartmentRow): Department => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  color: row.color as DepartmentColor,
  active: row.active,
  jobCount: row.job_count ?? 0,
  openJobCount: row.open_job_count ?? 0,
  applicantCount: row.applicant_count ?? 0,
  createdAt: row.created_at,
});

export const toInterview = (row: InterviewRow): Interview => ({
  id: row.id,
  applicationId: row.application_id,
  jobId: row.job_id,
  title: row.title,
  type: row.interview_type,
  round: row.round_number,
  startsAt: row.starts_at,
  endsAt: row.ends_at,
  timeZone: row.time_zone,
  provider: row.meeting_provider,
  meetingUrl: row.meeting_url,
  location: row.location,
  calBooked: row.cal_booking_uid !== null,
  status: row.status,
  confirmation: row.confirmation_status,
  confirmedAt: row.confirmed_at,
  candidateInstructions: row.candidate_instructions,
  internalNotes: row.internal_notes,
  cancelReason: row.cancel_reason,
  roundReason: row.round_reason,
  emailSentAt: row.email_sent_at,
  completedAt: row.completed_at,
  cancelledAt: row.cancelled_at,
  createdAt: row.created_at,
  candidateName: row.candidate_name,
  candidateEmail: row.candidate_email,
  candidatePhone: row.candidate_phone,
  jobLocation: row.job_location,
  applicationStatus: row.application_status,
  jobTitle: row.job_title,
  departmentName: row.department_name,
  departmentColor: row.department_color as DepartmentColor | null,
  participants: row.participants ?? [],
  feedbackCount: row.feedback_count,
  lastEmailStatus: row.last_email_status,
  lastEmailId: row.last_email_id,
});

export const toOffer = (row: OfferRow, seesPay: boolean): Offer => ({
  id: row.id,
  applicationId: row.application_id,
  status: row.status,
  pay: seesPay ? { salary: row.salary, currency: row.currency, period: row.period } : null,
  joiningDate: row.joining_date,
  expiresOn: row.expires_on,
  note: seesPay ? row.note : null,
  declineReason: row.decline_reason,
  createdByName: row.created_by_name,
  approvedByName: row.approved_by_name,
  approvedAt: row.approved_at,
  sentAt: row.sent_at,
  answeredAt: row.answered_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const ratingsOf = ({ technical, communication, role_fit: roleFit }: InterviewFeedbackRow): InterviewFeedback["ratings"] =>
  technical === null || communication === null || roleFit === null ? null : { technical: Number(technical), communication: Number(communication), roleFit: Number(roleFit) };

export const toInterviewFeedback = (row: InterviewFeedbackRow): InterviewFeedback => ({
  id: row.id,
  interviewId: row.interview_id,
  interviewerId: row.interviewer_id,
  interviewerName: row.interviewer_name,
  rating: averageRating(ratingsOf(row)) ?? row.rating,
  ratings: ratingsOf(row),
  comments: row.comments,
  strengths: row.strengths,
  concerns: row.concerns,
  recommendation: row.recommendation,
  submittedAt: row.submitted_at,
  updatedAt: row.updated_at,
  interviewTitle: row.interview_title ?? null,
  round: row.round_number ?? null,
});

export const toHrFolder = (row: HrFolderRow): HrFolder => ({
  id: row.id,
  parentId: row.parent_id,
  name: row.name,
  departmentId: row.department_id,
  departmentName: row.department_name,
  jobId: row.job_id,
  jobTitle: row.job_title,
  visibility: row.visibility,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  folderCount: row.folder_count ?? 0,
  documentCount: row.document_count ?? 0,
});

export const toHrDocument = (row: HrDocumentRow): HrDocument => ({
  id: row.id,
  folderId: row.folder_id,
  folderName: row.folder_name ?? null,
  filename: row.filename,
  mimeType: row.mime_type,
  sizeBytes: Number(row.size_bytes),
  applicationId: row.application_id,
  candidateName: row.candidate_name,
  jobId: row.job_id,
  jobTitle: row.job_title,
  tags: row.tags,
  visibility: row.visibility,
  uploadedByName: row.uploaded_by_name,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});
