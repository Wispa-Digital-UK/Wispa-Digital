import { z } from "zod";
import { MEDIA_MIME_TYPES, mediaKinds, socialPlatforms, VIDEO_SOURCE_MAX_BYTES, values } from "@/config/options";
import { PASSWORD_MIN_LENGTH } from "@/config/passwords";
import { maxBytesFor, tooLargeMessage } from "@/lib/media-kinds";
import { normalizePath } from "@/lib/seo-paths";
import {
  checkbox,
  idSchema,
  imageField,
  imageRefSchema,
  json,
  lineList,
  optionalLink,
  optionalText,
  optionalUrl,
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
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(128, "Use at most 128 characters");

export const inviteAdminSchema = z.object({
  name: requiredText("Name", 80),
  email: z.email("Enter a valid email address").max(200).transform((v) => v.toLowerCase()),
  role: z.enum(ADMIN_ROLES),
});

/** The invite page: a new password, typed twice. */
export const acceptInviteSchema = z
  .object({
    token: z.string().regex(/^[\w-]{43}$/, "This invite link is not valid."),
    password,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { message: "Passwords don't match", path: ["confirmPassword"] });

export const adminStatusSchema = z.object({ userId: idSchema, status: z.enum(["active", "suspended"]) });

/** One role's row of the permission matrix; unknown permissions are dropped by the service. */
export const rolePermissionsSchema = z.object({
  role: z.enum(ADMIN_ROLES).exclude(["admin"]),
  permissions: z.array(z.string().regex(/^[a-z]+:[a-z]+$/)).max(200),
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
const uploadedFile = {
  filename: z.string().trim().min(1).max(200),
  mimeType: z.enum(MEDIA_MIME_TYPES, { error: "Only images (PNG, JPG, WebP, GIF, AVIF, SVG, ICO) and MP4 or WebM videos can be uploaded" }),
  sizeBytes: z.number().int().positive(),
};

/** Images and videos have different caps, so the size is checked against the file's type. */
const withinSizeLimit = (file: { mimeType: string; sizeBytes: number }, ctx: z.RefinementCtx) => {
  if (file.sizeBytes > maxBytesFor(file.mimeType)) {
    ctx.addIssue({ code: "custom", path: ["sizeBytes"], message: tooLargeMessage(file.mimeType) });
  }
};

export const finalizeMediaSchema = z
  .object({
    ...uploadedFile,
    path: z.string().regex(/^uploads\/\d{4}\/\d{2}\/[a-z0-9-]+\.[a-z0-9]+$/, "Invalid upload path"),
    width: z.number().int().positive().nullable(),
    height: z.number().int().positive().nullable(),
    alt: z.string().trim().max(300).default(""),
    durationSeconds: z.number().nonnegative().max(3600).nullable().default(null),
    poster: imageRefSchema.nullable().default(null),
    /** Set when the browser compressed the file before uploading it. */
    originalSizeBytes: z.number().int().positive().max(VIDEO_SOURCE_MAX_BYTES).nullable().default(null),
  })
  .superRefine(withinSizeLimit);

export const requestUploadSchema = z.object(uploadedFile).superRefine(withinSizeLimit);

export const mediaAltSchema = z.object({ id: idSchema, alt: z.string().trim().max(300) });

export const mediaPosterSchema = z.object({ id: idSchema, poster: imageRefSchema.nullable() });

export const mediaQuerySchema = z.object({
  page: z.number().int().positive().default(1),
  search: z.string().trim().max(100).optional(),
  kind: z.enum(values(mediaKinds)).optional(),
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
  canonicalUrl: optionalUrl().transform((value) => value?.replace(/\/+$/, "") ?? null),
  robotsBlockAi: checkbox(),
  robotsDisallow: lineList("Hidden paths", 50, 200)
    .refine((paths) => paths.every((path) => path.startsWith("/")), "Start each path with /, e.g. /careers/apply")
    .transform((paths) => [...new Set(paths.map(normalizePath))]),
});

const filterValue = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .catch(undefined)
    .transform((value) => value || undefined);

/** The activity log's filters from the address bar (`type`, `action`, `user`, `from`, `to`, `search`). */
export const activityFiltersSchema = z
  .object({
    type: filterValue(60),
    action: filterValue(30),
    user: filterValue(200),
    from: z.iso.date().optional().catch(undefined),
    to: z.iso.date().optional().catch(undefined),
    search: filterValue(100),
  })
  .transform(({ type, user, ...rest }) => ({ ...rest, entityType: type, actorEmail: user }));
