import { z } from "zod";
import { MEDIA_MAX_BYTES, MEDIA_MIME_TYPES, socialPlatforms, values } from "@/config/options";
import {
  checkbox,
  idSchema,
  imageField,
  json,
  optionalLink,
  optionalText,
  requiredText,
} from "@/lib/validations/common";
import { ADMIN_ROLES } from "@/types/auth";

export const siteSettingsSchema = z.object({
  siteName: requiredText("Site name", 80),
  logo: imageField(),
  favicon: imageField(),
  contactEmail: z.email("Enter a valid email address").max(200),
  contactPhone: optionalText(40),
  address: optionalText(300),
  socialLinks: json(
    z
      .array(
        z.object({
          platform: z.enum(values(socialPlatforms)),
          url: z.url({ protocol: /^https?$/, error: "Enter a full URL starting with https://" }).max(500),
        }),
      )
      .max(12)
      .default([]),
  ),
  announcementEnabled: checkbox(),
  announcementText: optionalText(160),
  announcementHref: optionalLink(),
}).refine((value) => !value.announcementEnabled || value.announcementText, {
  message: "Add announcement text or turn the bar off",
  path: ["announcementText"],
});
const password = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(128, "Use at most 128 characters");

export const createAdminSchema = z.object({
  name: requiredText("Name", 80),
  email: z.email("Enter a valid email address").max(200).transform((v) => v.toLowerCase()),
  password,
  role: z.enum(ADMIN_ROLES),
});
export const updateRoleSchema = z.object({ userId: idSchema, role: z.enum(ADMIN_ROLES) });

export const resetPasswordSchema = z.object({ userId: idSchema, password });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: password,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: "Passwords don't match", path: ["confirmPassword"] });

export const loginSchema = z.object({
  email: z.email("Enter a valid email address").transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Enter your password").max(128),
  next: z.string().optional(),
});

/** Sent by the browser after it PUTs a file to a signed upload URL. */
export const finalizeMediaSchema = z.object({
  path: z.string().regex(/^uploads\/\d{4}\/\d{2}\/[a-z0-9-]+\.[a-z0-9]+$/, "Invalid upload path"),
  filename: z.string().trim().min(1).max(200),
  mimeType: z.enum(MEDIA_MIME_TYPES),
  sizeBytes: z.number().int().positive().max(MEDIA_MAX_BYTES, "File is larger than 10 MB"),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  alt: z.string().trim().max(300).default(""),
});

export const requestUploadSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  mimeType: z.enum(MEDIA_MIME_TYPES, { error: "Only images (PNG, JPG, WebP, GIF, AVIF, SVG, ICO) can be uploaded" }),
  sizeBytes: z.number().int().positive().max(MEDIA_MAX_BYTES, "File is larger than 10 MB"),
});

export const mediaAltSchema = z.object({ id: idSchema, alt: z.string().trim().max(300) });

export const mediaQuerySchema = z.object({
  page: z.number().int().positive().default(1),
  search: z.string().trim().max(100).optional(),
});

export const seoSettingsSchema = z.object({
  seoTitle: requiredText("Default meta title", 70),
  seoDescription: requiredText("Default meta description", 170),
  ogImage: imageField(),
  titleTemplate: requiredText("Title template", 80).refine((value) => value.includes("%s"), "Include %s where the page title goes"),
  robotsIndex: checkbox(),
  twitterHandle: z
    .string()
    .trim()
    .regex(/^@?\w{1,15}$|^$/, "Up to 15 letters, numbers or underscores")
    .transform((value) => value.replace(/^@/, "")),
  googleSiteVerification: z
    .string()
    .trim()
    .max(120)
    .regex(/^[\w-]*$/, "Paste only the content value of the meta tag"),
});
