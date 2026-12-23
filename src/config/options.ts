import type { SelectOption } from "@/types/common";
import type { UploadRules } from "@/types/services";

/** The blog Author select's "Other" choice: a typed name, saved to Team as a hidden guest author. */
export const OTHER_AUTHOR = "other";

/** Fixed option lists shared by admin forms, validation and public pages. */
export const technologyCategories = [
  { value: "frontend", label: "Frontend" },
  { value: "backend", label: "Backend" },
  { value: "mobile", label: "Mobile" },
  { value: "cloud", label: "Cloud & DevOps" },
  { value: "data", label: "Data & AI" },
  { value: "design", label: "Design" },
  { value: "marketing", label: "Marketing" },
] as const;
export const employmentTypes = [
  { value: "full-time", label: "Full-time" },
  { value: "part-time", label: "Part-time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
] as const;
export const workModes = [
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "on-site", label: "On-site" },
] as const;
export const socialPlatforms = [
  { value: "linkedin", label: "LinkedIn" },
  { value: "x", label: "X (Twitter)" },
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "github", label: "GitHub" },
  { value: "dribbble", label: "Dribbble" },
  { value: "behance", label: "Behance" },
  { value: "youtube", label: "YouTube" },
  { value: "tiktok", label: "TikTok" },
] as const;
/** Animated visuals a case study can show on its card instead of the cover image. */
export const caseVisuals = [
  { value: "fis", label: "Catalogue system (Furniture Instore)" },
  { value: "sd", label: "Modular sofas (Sofa Direct)" },
  { value: "isf", label: "Before and after film (Interior Shop Fitters)" },
  { value: "engine", label: "Production pipeline (AI Production Studio)" },
] as const;
/** Icon keys a service can use; the components map them to lucide icons. */
export const serviceIcons = [
  { value: "code", label: "Code" },
  { value: "smartphone", label: "Smartphone" },
  { value: "palette", label: "Palette" },
  { value: "megaphone", label: "Megaphone" },
  { value: "search", label: "Search" },
  { value: "shopping-bag", label: "Shopping bag" },
  { value: "layers", label: "Layers" },
  { value: "chart", label: "Chart" },
  { value: "sparkles", label: "Sparkles" },
  { value: "rocket", label: "Rocket" },
  { value: "globe", label: "Globe" },
  { value: "cpu", label: "Chip" },
] as const;
export const values = <T extends readonly { value: string }[]>(options: T) =>
  options.map((option) => option.value) as unknown as [T[number]["value"], ...T[number]["value"][]];

export const labelFor = (options: readonly SelectOption[], value: string): string =>
  options.find((option) => option.value === value)?.label ?? value;

export const IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/svg+xml",
  "image/x-icon",
  "image/vnd.microsoft.icon",
] as const;
/** Kept small on purpose: every view is served from Supabase, and the free plan has 5 GB of egress a month. */
export const VIDEO_MIME_TYPES = ["video/mp4", "video/webm"] as const;
export const MEDIA_MIME_TYPES = [...IMAGE_MIME_TYPES, ...VIDEO_MIME_TYPES] as const;
export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
export const VIDEO_MAX_BYTES = 15 * 1024 * 1024;
/** A video can be picked at up to this size: it is compressed in the browser before upload, and must then fit VIDEO_MAX_BYTES. */
export const VIDEO_SOURCE_MAX_BYTES = 300 * 1024 * 1024;
/** Structured data the SEO page can add. Blog posts get Article data automatically. */
export const schemaTypes = [
  { value: "Organization", label: "Organization" },
  { value: "LocalBusiness", label: "Local business" },
  { value: "FAQPage", label: "FAQ page" },
  { value: "Service", label: "Service" },
] as const;
/** Permanent moves pass search ranking to the new address; temporary ones keep the old address indexed. */
export const redirectStatuses = [
  { value: "308", label: "Permanent (308)" },
  { value: "307", label: "Temporary (307)" },
] as const;
/** Common LocalBusiness subtypes for an agency; any schema.org subtype name also works. */
export const businessTypes = [
  { value: "ProfessionalService", label: "Professional service" },
  { value: "LocalBusiness", label: "Local business (general)" },
  { value: "Store", label: "Store" },
] as const;
export const mediaKinds = [
  { value: "image", label: "Images" },
  { value: "video", label: "Videos" },
] as const;

/** CVs: what the private bucket accepts (it enforces the same rules). */
export const CV_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;
export const CV_MAX_BYTES = 5 * 1024 * 1024;

/** Requirements attached to an enquiry: what the private bucket accepts for them, and how many. */
export const ATTACHMENT_MIME_TYPES = [
  ...CV_MIME_TYPES,
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/zip",
  "application/x-zip-compressed",
] as const;
export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

/** Files a client attaches to a portal message, or a visitor to an enquiry. */
export const ATTACHMENT_RULES: UploadRules = { types: ATTACHMENT_MIME_TYPES, maxBytes: ATTACHMENT_MAX_BYTES, kinds: "PDFs, Office files, images, text or a zip" };
export const MAX_ATTACHMENTS = 3;
/** What the file picker offers; the types above are checked again before uploading. */
export const ATTACHMENT_ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.png,.jpg,.jpeg,.webp,.zip";

/** The job title stored on an application sent without picking an opening. */
export const GENERAL_APPLICATION = "General application";
