import type {
  blogPostSchema,
  caseStudySchema,
  serviceSchema,
  teamMemberSchema,
  technologySchema,
  testimonialSchema,
} from "@/lib/validations/content";
import type { invoiceSchema, paymentSchema, proposalSchema } from "@/lib/validations/billing";
import type { clientContactSchema, clientSchema, leadSchema } from "@/lib/validations/crm";
import type { replySchema } from "@/lib/validations/email";
import type { filteredFiltersSchema } from "@/lib/validations/screening";
import type {
  applicantFiltersSchema,
  removalSchema,
  candidateEmailSchema,
  conflictCheckSchema,
  interviewSlotsSchema,
  departmentSchema,
  documentDetailsSchema,
  documentSearchSchema,
  documentUploadSchema,
  emailTemplateSchema,
  feedbackSchema,
  folderSchema,
  interviewFiltersSchema,
  interviewSchema,
  jobFiltersSchema,
  jobIntentSchema,
  jobOpeningSchema,
  offerSchema,
  rescheduleSchema,
} from "@/lib/validations/hiring";
import type {
  deliverableRequestSchema,
  deliverableResponseSchema,
  portalInviteSchema,
  portalMessageSchema,
  portalProfileSchema,
  portalShareSchema,
  portalThreadSchema,
  staffMessageSchema,
  staffThreadFiltersSchema,
  teamRequestSchema,
} from "@/lib/validations/portal";
import type {
  deliverableSchema,
  documentSchema,
  meetingSchema,
  milestoneSchema,
  projectContactSchema,
  projectFiltersSchema,
  projectSchema,
  staffThreadSchema,
  taskFiltersSchema,
  taskSchema,
} from "@/lib/validations/projects";
import type { redirectSchema, seoEntrySchema, seoSchemaFormSchema } from "@/lib/validations/seo";
import type { finalizeMediaSchema, inviteAdminSchema, requestUploadSchema, seoSettingsSchema, siteSettingsSchema } from "@/lib/validations/system";
import type { z } from "zod";

export type ServiceInput = z.infer<typeof serviceSchema>;

export type CaseStudyInput = z.infer<typeof caseStudySchema>;

export type BlogPostInput = z.infer<typeof blogPostSchema>;

export type TeamMemberInput = z.infer<typeof teamMemberSchema>;

export type TestimonialInput = z.infer<typeof testimonialSchema>;

export type TechnologyInput = z.infer<typeof technologySchema>;

export type JobOpeningInput = z.infer<typeof jobOpeningSchema>;

export type JobIntent = z.infer<typeof jobIntentSchema>;

export type RemovalInput = z.infer<typeof removalSchema>;
export type ApplicantFiltersInput = z.infer<typeof applicantFiltersSchema>;
export type OfferInput = z.infer<typeof offerSchema>;
export type InterviewInput = z.infer<typeof interviewSchema>;
export type RescheduleInput = z.infer<typeof rescheduleSchema>;
export type FeedbackInput = z.infer<typeof feedbackSchema>;
export type CandidateEmailInput = z.infer<typeof candidateEmailSchema>;
export type EmailTemplateInput = z.infer<typeof emailTemplateSchema>;
export type ConflictCheckInput = z.infer<typeof conflictCheckSchema>;
export type InterviewSlotsInput = z.infer<typeof interviewSlotsSchema>;
export type InterviewFiltersInput = z.infer<typeof interviewFiltersSchema>;
export type FolderInput = z.infer<typeof folderSchema>;
export type DocumentUploadInput = z.infer<typeof documentUploadSchema>;
export type DocumentDetailsInput = z.infer<typeof documentDetailsSchema>;
export type DocumentSearchInput = z.infer<typeof documentSearchSchema>;
export type JobFiltersInput = z.infer<typeof jobFiltersSchema>;

export type DepartmentInput = z.infer<typeof departmentSchema>;

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;

export type SeoSettingsInput = z.infer<typeof seoSettingsSchema>;

export type InviteAdminInput = z.infer<typeof inviteAdminSchema>;
export type PortalInviteInput = z.infer<typeof portalInviteSchema>;
export type PortalMessageInput = z.infer<typeof portalMessageSchema>;
export type PortalThreadInput = z.infer<typeof portalThreadSchema>;
export type PortalProfileInput = z.infer<typeof portalProfileSchema>;
export type PortalShareInput = z.infer<typeof portalShareSchema>;
export type DeliverableResponseInput = z.infer<typeof deliverableResponseSchema>;
export type DeliverableRequestInput = z.infer<typeof deliverableRequestSchema>;
export type TeamRequestInput = z.infer<typeof teamRequestSchema>;
export type StaffMessageInput = z.infer<typeof staffMessageSchema>;
export type StaffThreadFilters = z.infer<typeof staffThreadFiltersSchema>;

export type LeadInput = z.infer<typeof leadSchema>;

export type RequestUploadInput = z.infer<typeof requestUploadSchema>;

export type FinalizeMediaInput = z.infer<typeof finalizeMediaSchema>;

export type RedirectInput = z.infer<typeof redirectSchema>;

export type SeoSchemaInput = z.infer<typeof seoSchemaFormSchema>;

export type SeoEntryInput = z.infer<typeof seoEntrySchema>;

export type ClientInput = z.infer<typeof clientSchema>;

export type ClientContactInput = z.infer<typeof clientContactSchema>;

export type ProposalInput = z.infer<typeof proposalSchema>;

export type InvoiceInput = z.infer<typeof invoiceSchema>;

export type PaymentInput = z.infer<typeof paymentSchema>;

export type ReplyInput = z.infer<typeof replySchema>;

export type ProjectInput = z.infer<typeof projectSchema>;
export type ProjectFilters = z.infer<typeof projectFiltersSchema>;
export type TaskInput = z.infer<typeof taskSchema>;
export type TaskFilters = z.infer<typeof taskFiltersSchema>;
export type MilestoneInput = z.infer<typeof milestoneSchema>;
export type MeetingInput = z.infer<typeof meetingSchema>;
export type DeliverableInput = z.infer<typeof deliverableSchema>;
export type DocumentInput = z.infer<typeof documentSchema>;
export type ProjectContactInput = z.infer<typeof projectContactSchema>;
export type StaffThreadInput = z.infer<typeof staffThreadSchema>;
export type FilteredFiltersInput = z.infer<typeof filteredFiltersSchema>;
