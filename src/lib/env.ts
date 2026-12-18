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
});

let cached: Env | undefined;

/**
 * Validated server environment. Parsed lazily so `next build` can compile
 * routes without secrets; the first request that needs them fails loudly.
 */
export function env(): Env {
  if (!cached) {
    const result = schema.safeParse(process.env);
    if (!result.success) {
      throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
    }
    cached = result.data;
  }
  return cached;
}
