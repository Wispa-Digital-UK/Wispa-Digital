import type {
  blogPostSchema,
  caseStudySchema,
  jobOpeningSchema,
  serviceSchema,
  teamMemberSchema,
  technologySchema,
  testimonialSchema,
} from "@/lib/validations/content";
import type { leadSchema } from "@/lib/validations/crm";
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

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;

export type SeoSettingsInput = z.infer<typeof seoSettingsSchema>;

export type InviteAdminInput = z.infer<typeof inviteAdminSchema>;

export type LeadInput = z.infer<typeof leadSchema>;

export type RequestUploadInput = z.infer<typeof requestUploadSchema>;

export type FinalizeMediaInput = z.infer<typeof finalizeMediaSchema>;

export type RedirectInput = z.infer<typeof redirectSchema>;

export type SeoSchemaInput = z.infer<typeof seoSchemaFormSchema>;

export type SeoEntryInput = z.infer<typeof seoEntrySchema>;
