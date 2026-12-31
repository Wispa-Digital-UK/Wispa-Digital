import "server-only";
import { z } from "zod";
import type { Env } from "@/types/env";

export const schema = z.object({
  DATABASE_URL: z
    .string()
    .regex(/^postgres(ql)?:\/\//, "DATABASE_URL must be a postgres:// connection string"),
  DATABASE_SSL: z.enum(["disable", "no-verify", "verify"]).optional(),
  DATABASE_POOL_MAX: z.coerce.number().int().positive().max(50).default(5),
  SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SUPABASE_MEDIA_BUCKET: z.string().min(1).default("media"),
  SUPABASE_PRIVATE_BUCKET: z.string().min(1).default("private"),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  BETTER_AUTH_URL: z.url(),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  IP_HASH_SALT: z.string().min(16).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(3).optional(),
  ADMIN_NOTIFY_EMAIL: z.email().optional(),
  // Cal.com (Cloud or self-hosted). Booking needs the address, the user, the event type and the webhook secret;
  // the API's address and key only add "Sync from Cal.com" and cancelling from the admin.
  CALCOM_BASE_URL: z.url().optional(),
  CALCOM_USERNAME: z.string().min(1).optional(),
  CALCOM_EVENT_SLUG: z.string().min(1).default("client-meeting"),
  // The event type interviews are booked with; without it, the client meeting's.
  CALCOM_INTERVIEW_EVENT_SLUG: z.string().min(1).optional(),
  CALCOM_WEBHOOK_SECRET: z.string().min(16, "CALCOM_WEBHOOK_SECRET must be at least 16 characters").optional(),
  CALCOM_API_URL: z.url().optional(),
  CALCOM_API_KEY: z.string().min(1).optional(),
  // Most portal logins a client can have (counting open team member requests) before the team has to step in.
  PORTAL_MEMBER_LIMIT: z.coerce.number().int().min(1).max(100).default(5),
  // Sent as "Authorization: Bearer <secret>" by the scheduler that runs /api/cron/* (Vercel Cron does this by itself).
  CRON_SECRET: z.string().min(16, "CRON_SECRET must be at least 16 characters").optional(),
  // Google Drive backup of Hiring (see docs/drive-backup.md). Checked where they are used, so a wrong one stops only the backup.
  GOOGLE_DRIVE_CLIENT_ID: z.string().optional(),
  GOOGLE_DRIVE_CLIENT_SECRET: z.string().optional(),
  DRIVE_TOKEN_KEY: z.string().optional(),
});

let cached: Env | undefined;

/**
 * Validated server environment. Parsed lazily so `next build` can compile
 * routes without secrets; the first request that needs them fails loudly.
 */
export function env(): Env {
  if (!cached) {
    // A setting left empty counts as not set.
    const filled = Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== ""));
    const result = schema.safeParse(filled);
    if (!result.success) {
      throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
    }
    cached = result.data;
  }
  return cached;
}
