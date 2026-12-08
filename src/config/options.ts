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
export type TechnologyCategory = (typeof technologyCategories)[number]["value"];

export const employmentTypes = [
  { value: "full-time", label: "Full-time" },
  { value: "part-time", label: "Part-time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
] as const;
export type EmploymentType = (typeof employmentTypes)[number]["value"];

export const workModes = [
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "on-site", label: "On-site" },
] as const;
export type WorkMode = (typeof workModes)[number]["value"];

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
export type SocialPlatform = (typeof socialPlatforms)[number]["value"];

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
export type ServiceIcon = (typeof serviceIcons)[number]["value"];

export const values = <T extends readonly { value: string }[]>(options: T) =>
  options.map((option) => option.value) as unknown as [T[number]["value"], ...T[number]["value"][]];

export const labelFor = (options: readonly { value: string; label: string }[], value: string): string =>
  options.find((option) => option.value === value)?.label ?? value;

export const MEDIA_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/svg+xml",
  "image/x-icon",
  "image/vnd.microsoft.icon",
] as const;
export const MEDIA_MAX_BYTES = 10 * 1024 * 1024;
